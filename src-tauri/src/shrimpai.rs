//! ShrimpAI (shrimpai.cc) user-facing API proxy.
//!
//! shrimpai.cc 是 New API v1.0.0-rc.x 实例，user 端登录用 cookie session。
//! 由于浏览器 webview 跨域 cookie 受 SameSite/Secure 限制，这里走 Rust
//! 旁路代理：保持单个 session cookie，前端调 invoke 命令完成 login / self / log.

use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::State;

const SHRIMPAI_BASE: &str = "https://shrimpai.cc";

#[derive(Default)]
pub struct ShrimpaiState {
    /// "session=xxx" cookie 值字符串
    pub session_cookie: Mutex<Option<String>>,
    /// 已登录用户的 access token（GET /api/user/token 拿）
    pub access_token: Mutex<Option<String>>,
    /// 已登录用户的 user_id（New API 要求所有认证请求带 New-Api-User header）
    pub user_id: Mutex<Option<i64>>,
}

#[derive(Deserialize)]
struct ApiEnvelope<T> {
    success: bool,
    message: Option<String>,
    data: Option<T>,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LoginUserData {
    pub id: i64,
    pub username: String,
    #[serde(default)]
    pub display_name: String,
    #[serde(default)]
    pub role: i32,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct SelfUserData {
    pub id: i64,
    pub username: String,
    #[serde(default)]
    pub display_name: String,
    #[serde(default)]
    pub email: String,
    #[serde(default)]
    pub quota: i64,
    #[serde(default)]
    pub used_quota: i64,
    #[serde(default)]
    pub request_count: i64,
    #[serde(default)]
    pub group: String,
    #[serde(default)]
    pub access_token: String,
}

#[derive(Serialize)]
pub struct LoggedInResponse {
    pub user: LoginUserData,
    pub access_token: String,
}

fn build_client() -> reqwest::Client {
    reqwest::Client::builder()
        .user_agent("ShrimpAI-ModelButler/0.1")
        .build()
        .expect("reqwest client")
}

/// 取已登录状态：返回 (session_cookie, user_id) 或 "未登录" 错误
fn auth_state(state: &ShrimpaiState) -> Result<(String, i64), String> {
    let cookie = state
        .session_cookie
        .lock()
        .unwrap()
        .clone()
        .ok_or_else(|| "未登录".to_string())?;
    let user_id = state
        .user_id
        .lock()
        .unwrap()
        .ok_or_else(|| "未登录".to_string())?;
    Ok((cookie, user_id))
}

fn extract_session_cookie(resp: &reqwest::Response) -> Option<String> {
    let headers = resp.headers().get_all(reqwest::header::SET_COOKIE);
    for v in headers.iter() {
        let s = match v.to_str() {
            Ok(s) => s,
            Err(_) => continue,
        };
        log::debug!("[shrimpai] Set-Cookie line: {}", s);
        if let Some(first) = s.split(';').next() {
            let first = first.trim();
            if first.starts_with("session=") {
                return Some(first.to_string());
            }
        }
    }
    None
}

#[tauri::command]
pub async fn shrimpai_login(
    state: State<'_, ShrimpaiState>,
    username: String,
    password: String,
) -> Result<LoggedInResponse, String> {
    let client = build_client();
    let body = serde_json::json!({ "username": username, "password": password });
    let resp = client
        .post(format!("{}/api/user/login?turnstile=", SHRIMPAI_BASE))
        .json(&body)
        .send()
        .await
        .map_err(|e| format!("network: {e}"))?;
    log::info!(
        "[shrimpai] login response status={} headers={:?}",
        resp.status(),
        resp.headers()
            .iter()
            .map(|(k, v)| (k.to_string(), v.to_str().unwrap_or("?").to_string()))
            .collect::<Vec<_>>()
    );

    let cookie = extract_session_cookie(&resp);
    let env: ApiEnvelope<LoginUserData> = resp
        .json()
        .await
        .map_err(|e| format!("decode: {e}"))?;
    if !env.success {
        return Err(env.message.unwrap_or_else(|| "登录失败".into()));
    }
    let user = env.data.ok_or_else(|| "登录响应缺少 data".to_string())?;
    let cookie = cookie.ok_or_else(|| "登录响应缺少 session cookie".to_string())?;
    log::info!("[shrimpai] login ok, user_id={} cookie_len={}", user.id, cookie.len());

    {
        let mut g = state.session_cookie.lock().unwrap();
        *g = Some(cookie.clone());
    }
    {
        let mut g = state.user_id.lock().unwrap();
        *g = Some(user.id);
    }

    // 重要：不要调 /api/user/token —— 那是 RESET 操作，会让用户旧 token 失效。
    // 用 /api/user/self 的 access_token 字段（已有 token）即可。
    let self_resp = client
        .get(format!("{}/api/user/self", SHRIMPAI_BASE))
        .header("Cookie", cookie.clone())
        .header("New-Api-User", user.id.to_string())
        .send()
        .await
        .map_err(|e| format!("self network: {e}"))?;
    log::info!("[shrimpai] /api/user/self status={}", self_resp.status());
    let self_env: ApiEnvelope<SelfUserData> = self_resp
        .json()
        .await
        .map_err(|e| format!("self decode: {e}"))?;
    let access_token = self_env
        .data
        .as_ref()
        .map(|d| d.access_token.clone())
        .unwrap_or_default();
    if !access_token.is_empty() {
        let mut g = state.access_token.lock().unwrap();
        *g = Some(access_token.clone());
    }

    Ok(LoggedInResponse {
        user,
        access_token,
    })
}

#[tauri::command]
pub async fn shrimpai_self(
    state: State<'_, ShrimpaiState>,
) -> Result<SelfUserData, String> {
    log::info!("[shrimpai] shrimpai_self invoked");
    let (cookie, user_id) = auth_state(&state)?;
    let client = build_client();
    let resp = client
        .get(format!("{}/api/user/self", SHRIMPAI_BASE))
        .header("Cookie", cookie)
        .header("New-Api-User", user_id.to_string())
        .send()
        .await
        .map_err(|e| format!("network: {e}"))?;
    log::info!("[shrimpai] /api/user/self status={}", resp.status());
    let text = resp.text().await.map_err(|e| format!("body: {e}"))?;
    log::debug!("[shrimpai] /api/user/self body: {}", text);
    let env: ApiEnvelope<SelfUserData> = serde_json::from_str(&text)
        .map_err(|e| format!("decode: {e} (body: {})", text.chars().take(200).collect::<String>()))?;
    if !env.success {
        return Err(env.message.unwrap_or_else(|| "查询失败".into()));
    }
    env.data.ok_or_else(|| "响应缺少 data".to_string())
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LogStat {
    #[serde(default)]
    pub quota: i64,
    #[serde(default)]
    pub rpm: i64,
    #[serde(default)]
    pub tpm: i64,
    #[serde(default)]
    pub token: i64,
}

#[tauri::command]
pub async fn shrimpai_log_stat(
    state: State<'_, ShrimpaiState>,
    days: Option<u32>,
) -> Result<LogStat, String> {
    log::info!("[shrimpai] shrimpai_log_stat invoked days={:?}", days);
    let (cookie, user_id) = auth_state(&state)?;
    let client = build_client();
    let days = days.unwrap_or(30);
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let start = now - (days as i64) * 86_400;
    let resp = client
        .get(format!(
            "{}/api/log/self/stat?start_timestamp={}&end_timestamp={}",
            SHRIMPAI_BASE, start, now
        ))
        .header("Cookie", cookie)
        .header("New-Api-User", user_id.to_string())
        .send()
        .await
        .map_err(|e| format!("network: {e}"))?;
    let env: ApiEnvelope<LogStat> = resp
        .json()
        .await
        .map_err(|e| format!("decode: {e}"))?;
    if !env.success {
        return Err(env.message.unwrap_or_else(|| "查询失败".into()));
    }
    Ok(env.data.unwrap_or(LogStat {
        quota: 0,
        rpm: 0,
        tpm: 0,
        token: 0,
    }))
}

#[tauri::command]
pub fn shrimpai_logout(state: State<'_, ShrimpaiState>) -> Result<(), String> {
    *state.session_cookie.lock().unwrap() = None;
    *state.access_token.lock().unwrap() = None;
    *state.user_id.lock().unwrap() = None;
    Ok(())
}

#[derive(Serialize, Deserialize, Debug)]
pub struct TokenItem {
    #[serde(default)]
    pub id: i64,
    #[serde(default)]
    pub name: String,
    /// 脱敏后的 key，形如 sk-x**********xxxx
    #[serde(default)]
    pub key: String,
    /// 1=enabled, 2=disabled, 3=expired
    #[serde(default)]
    pub status: i32,
    #[serde(default)]
    pub created_time: i64,
    #[serde(default)]
    pub accessed_time: i64,
    #[serde(default)]
    pub expired_time: i64,
    #[serde(default)]
    pub remain_quota: i64,
    #[serde(default)]
    pub used_quota: i64,
    #[serde(default)]
    pub unlimited_quota: bool,
    #[serde(default)]
    pub group: String,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct TokensPage {
    #[serde(default)]
    pub items: Vec<TokenItem>,
    #[serde(default)]
    pub total: i64,
    #[serde(default)]
    pub page: i64,
    #[serde(default)]
    pub page_size: i64,
}

/// GET /api/token/ — 列出用户的所有 API key（脱敏）
#[tauri::command]
pub async fn shrimpai_tokens(
    state: State<'_, ShrimpaiState>,
    page: Option<i64>,
    page_size: Option<i64>,
) -> Result<TokensPage, String> {
    log::info!("[shrimpai] shrimpai_tokens invoked");
    let (cookie, user_id) = auth_state(&state)?;
    let client = build_client();
    let page = page.unwrap_or(1).max(1);
    let page_size = page_size.unwrap_or(50).clamp(1, 100);
    let resp = client
        .get(format!(
            "{}/api/token/?p={}&page_size={}",
            SHRIMPAI_BASE, page, page_size
        ))
        .header("Cookie", cookie)
        .header("New-Api-User", user_id.to_string())
        .send()
        .await
        .map_err(|e| format!("network: {e}"))?;
    log::info!("[shrimpai] /api/token/ status={}", resp.status());
    let env: ApiEnvelope<TokensPage> = resp
        .json()
        .await
        .map_err(|e| format!("decode: {e}"))?;
    if !env.success {
        return Err(env.message.unwrap_or_else(|| "查询失败".into()));
    }
    Ok(env.data.unwrap_or(TokensPage {
        items: vec![],
        total: 0,
        page,
        page_size,
    }))
}

/// POST /api/token/:id/key — 取某个 token 的明文 key（用于复制）
#[tauri::command]
pub async fn shrimpai_token_key(
    state: State<'_, ShrimpaiState>,
    id: i64,
) -> Result<String, String> {
    log::info!("[shrimpai] shrimpai_token_key invoked id={}", id);
    let (cookie, user_id) = auth_state(&state)?;
    let client = build_client();
    let resp = client
        .post(format!("{}/api/token/{}/key", SHRIMPAI_BASE, id))
        .header("Cookie", cookie)
        .header("New-Api-User", user_id.to_string())
        .send()
        .await
        .map_err(|e| format!("network: {e}"))?;
    log::info!("[shrimpai] /api/token/{}/key status={}", id, resp.status());
    let env: ApiEnvelope<serde_json::Value> = resp
        .json()
        .await
        .map_err(|e| format!("decode: {e}"))?;
    if !env.success {
        return Err(env.message.unwrap_or_else(|| "获取失败".into()));
    }
    // /api/token/:id/key 返回的 data 可能是字符串或 { key: "..." }，两种都兜一下
    if let Some(v) = env.data {
        if let Some(s) = v.as_str() {
            return Ok(s.to_string());
        }
        if let Some(k) = v.get("key").and_then(|x| x.as_str()) {
            return Ok(k.to_string());
        }
        return Ok(v.to_string());
    }
    Err("响应缺少 key".into())
}

#[derive(Serialize, Deserialize, Debug)]
pub struct QuotaDataPoint {
    #[serde(default)]
    pub id: i64,
    #[serde(default)]
    pub user_id: i64,
    #[serde(default)]
    pub username: String,
    #[serde(default)]
    pub model_name: String,
    /// 日时间戳（秒）
    #[serde(default)]
    pub created_at: i64,
    #[serde(default)]
    pub token_used: i64,
    #[serde(default)]
    pub count: i64,
    #[serde(default)]
    pub quota: i64,
}

/// GET /api/data/self — 时间区间内按 day x model 聚合的用量明细。
/// 后端硬限制 1 个月，days 入参最大 30。
#[tauri::command]
pub async fn shrimpai_data_self(
    state: State<'_, ShrimpaiState>,
    days: Option<u32>,
) -> Result<Vec<QuotaDataPoint>, String> {
    log::info!("[shrimpai] shrimpai_data_self invoked days={:?}", days);
    let (cookie, user_id) = auth_state(&state)?;
    let client = build_client();
    let days = days.unwrap_or(7).min(30);
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let start = now - (days as i64) * 86_400;
    let resp = client
        .get(format!(
            "{}/api/data/self?start_timestamp={}&end_timestamp={}",
            SHRIMPAI_BASE, start, now
        ))
        .header("Cookie", cookie)
        .header("New-Api-User", user_id.to_string())
        .send()
        .await
        .map_err(|e| format!("network: {e}"))?;
    log::info!("[shrimpai] /api/data/self status={}", resp.status());
    let env: ApiEnvelope<Vec<QuotaDataPoint>> = resp
        .json()
        .await
        .map_err(|e| format!("decode: {e}"))?;
    if !env.success {
        return Err(env.message.unwrap_or_else(|| "查询失败".into()));
    }
    Ok(env.data.unwrap_or_default())
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LogItem {
    #[serde(default)]
    pub id: i64,
    #[serde(default)]
    pub created_at: i64,
    #[serde(default)]
    pub model_name: String,
    #[serde(default)]
    pub token_name: String,
    #[serde(default)]
    pub prompt_tokens: i64,
    #[serde(default)]
    pub completion_tokens: i64,
    #[serde(default)]
    pub quota: i64,
    #[serde(default)]
    pub content: String,
    #[serde(rename = "type", default)]
    pub log_type: i32,
}

#[derive(Serialize, Deserialize, Debug)]
pub struct LogsPage {
    #[serde(default)]
    pub items: Vec<LogItem>,
    #[serde(default)]
    pub total: i64,
    #[serde(default)]
    pub page: i64,
    #[serde(default)]
    pub page_size: i64,
}

/// GET /api/log/self — 用户调用日志（分页 + 可选筛选）。
#[tauri::command]
pub async fn shrimpai_logs(
    state: State<'_, ShrimpaiState>,
    page: Option<i64>,
    page_size: Option<i64>,
    days: Option<u32>,
    model_name: Option<String>,
) -> Result<LogsPage, String> {
    let (cookie, user_id) = auth_state(&state)?;
    let client = build_client();
    let page = page.unwrap_or(1).max(1);
    let page_size = page_size.unwrap_or(20).clamp(1, 100);
    let days = days.unwrap_or(30);
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let start = now - (days as i64) * 86_400;
    let model = model_name.unwrap_or_default();
    let url = format!(
        "{}/api/log/self?p={}&page_size={}&start_timestamp={}&end_timestamp={}&model_name={}",
        SHRIMPAI_BASE, page, page_size, start, now, model
    );
    let resp = client
        .get(url)
        .header("Cookie", cookie)
        .header("New-Api-User", user_id.to_string())
        .send()
        .await
        .map_err(|e| format!("network: {e}"))?;
    log::info!("[shrimpai] /api/log/self status={}", resp.status());
    let env: ApiEnvelope<LogsPage> = resp
        .json()
        .await
        .map_err(|e| format!("decode: {e}"))?;
    if !env.success {
        return Err(env.message.unwrap_or_else(|| "查询失败".into()));
    }
    Ok(env.data.unwrap_or(LogsPage {
        items: vec![],
        total: 0,
        page,
        page_size,
    }))
}
