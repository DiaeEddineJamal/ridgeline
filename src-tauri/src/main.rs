// The desktop app: one window with the game in it, and updates that come by themselves.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::{fs, path::PathBuf, process::Command, sync::Mutex};
use tauri::{webview::Color, AppHandle, Manager, RunEvent, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder};
use tauri_plugin_updater::UpdaterExt;

// an update that has been downloaded and checked: its version, its installer, and whether the game is to come back after it
#[derive(Default)]
struct Ready(Mutex<Option<(String, PathBuf)>>, Mutex<bool>);

// whether the game fills the screen is kept in a small file, since the window is there before the page
fn screen_file(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("window"))
}

#[tauri::command]
fn full(app: AppHandle, window: WebviewWindow, on: bool) {
    let _ = window.set_fullscreen(on);
    if let Some(f) = screen_file(&app) {
        let _ = f.parent().map(fs::create_dir_all);
        let _ = fs::write(f, if on { "full" } else { "window" });
    }
}

#[tauri::command]
fn is_full(window: WebviewWindow) -> bool {
    window.is_fullscreen().unwrap_or(false)
}

#[tauri::command]
fn quit(app: AppHandle) {
    app.exit(0)
}

// the version that waits to be installed, if there is one
#[tauri::command]
fn update(ready: State<Ready>) -> Option<String> {
    ready.0.lock().unwrap().as_ref().map(|r| r.0.clone())
}

#[tauri::command]
fn restart(app: AppHandle, ready: State<Ready>) {
    *ready.1.lock().unwrap() = true;
    app.exit(0)
}

// asks GitHub for a newer version and downloads it while the game goes on. the plugin refuses whatever isn't signed with our key
async fn look(app: AppHandle) -> Result<(), Box<dyn std::error::Error>> {
    let dir = app.path().app_local_data_dir()?.join("update");
    let _ = fs::remove_dir_all(&dir);
    if let Some(new) = app.updater()?.check().await? {
        let bytes = new.download(|_, _| {}, || {}).await?;
        fs::create_dir_all(&dir)?;
        let file = dir.join(format!("Ridgeline-{}-setup.exe", new.version));
        fs::write(&file, bytes)?;
        *app.state::<Ready>().0.lock().unwrap() = Some((new.version, file));
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.set_focus();
            }
        }))
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(Ready::default())
        .invoke_handler(tauri::generate_handler![full, is_full, quit, update, restart])
        .setup(|app| {
            let h = app.handle().clone();
            let full = screen_file(&h).and_then(|f| fs::read_to_string(f).ok()).map_or(true, |s| s != "window");
            let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("Ridgeline")
                .inner_size(1280.0, 720.0)
                .min_inner_size(800.0, 450.0)
                .background_color(Color(10, 13, 18, 255))
                // the first is what Tauri sets by itself. the second: on a computer with two graphics cards, the fast one
                .additional_browser_args("--disable-features=msWebOOUI,msPdfOOUI,msSmartScreenProtection --force_high_performance_gpu")
                .initialization_script(format!("window.APP={{version:'{}'}}", app.package_info().version));
            // RIDGELINE_TEST: the window stands beside the screen and takes no keys, so a test disturbs nobody
            if std::env::var_os("RIDGELINE_TEST").is_some() {
                window.position(-6000.0, 0.0).focused(false).skip_taskbar(true).build()?;
            } else {
                window.center().fullscreen(full).build()?;
            }
            tauri::async_runtime::spawn(async move {
                if let Err(e) = look(h).await {
                    eprintln!("no update: {e}");
                }
            });
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("the game could not start")
        .run(|app, event| {
            // whoever closes the game gets the new version then, without a question. /R starts it again
            if let RunEvent::Exit = event {
                let ready = app.state::<Ready>();
                let next = ready.0.lock().unwrap().take();
                if let Some((_, file)) = next {
                    let mut c = Command::new(file);
                    c.args(["/S", "/UPDATE"]);
                    if *ready.1.lock().unwrap() {
                        c.arg("/R");
                    }
                    let _ = c.spawn();
                }
            }
        });
}
