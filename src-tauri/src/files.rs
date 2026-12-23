// The pictures, sounds and roads of the game. They are not in the program but beside it, in files/, each named after what is in it (sha256).
// The list of them, files.json, is in the program (tools/dist.mjs), and the program is signed: whatever is read or downloaded has to be what that list says.
use futures_util::{stream, StreamExt};
use serde::Deserialize;
use sha2::{Digest, Sha256};
use std::{borrow::Cow, collections::{HashMap, HashSet}, fs, path::PathBuf, sync::Arc, time::Duration};
use tauri::{utils::assets::{AssetKey, AssetsIter, CspHash}, App, Assets, Runtime};

type Fail = Box<dyn std::error::Error + Send + Sync>;

// from: an address in front of a file's name. files: name, then what it is called in files/ and its size
#[derive(Deserialize, Default, Clone)]
pub struct List {
    pub from: String,
    pub files: HashMap<String, (String, u64)>,
}

impl List {
    // the ids become names of files, so nothing but a sha256 may stand there
    pub fn sound(&self) -> bool {
        self.files.values().all(|(id, _)| id.len() == 64 && id.bytes().all(|b| b.is_ascii_hexdigit()))
    }
}

pub fn dir() -> Option<PathBuf> {
    Some(std::env::current_exe().ok()?.parent()?.join("files"))
}

fn there(id: &str, size: u64) -> bool {
    dir().and_then(|d| fs::metadata(d.join(id)).ok()).is_some_and(|m| m.len() == size)
}

// one file from the internet into files/. it only gets its name once it is whole and right
async fn fetch(net: &reqwest::Client, from: &str, name: &str, id: &str, size: u64) -> Result<(), Fail> {
    let bytes = net.get(format!("{from}{name}")).send().await?.error_for_status()?.bytes().await?;
    let got: String = Sha256::digest(&bytes).iter().map(|b| format!("{b:02x}")).collect();
    if bytes.len() as u64 != size || got != id {
        return Err(format!("{name} is not what it should be").into());
    }
    let d = dir().ok_or("no folder")?;
    fs::create_dir_all(&d)?;
    let part = d.join(format!("{id}.part"));
    fs::write(&part, &bytes)?;
    fs::rename(part, d.join(id))?;
    Ok(())
}

fn net() -> Result<reqwest::Client, Fail> {
    // the updater does this as well, but a picture may be missing before it has looked
    let _ = rustls::crypto::ring::default_provider().install_default();
    Ok(reqwest::Client::builder().user_agent("Ridgeline").connect_timeout(Duration::from_secs(15)).read_timeout(Duration::from_secs(30)).build()?)
}

// how many bytes of a list aren't here yet
pub fn missing(list: &List) -> u64 {
    let mut seen = HashSet::new();
    list.files.values().filter(|(id, size)| !there(id, *size) && seen.insert(id)).map(|f| f.1).sum()
}

// everything on a list that isn't here yet, six at a time, each tried three times. what has come stays, so the next start goes on from there. came: told the size of each file that is here now
pub async fn bring(list: &List, came: impl Fn(u64)) -> Result<(), Fail> {
    if !list.sound() {
        return Err("a list that can't be right".into());
    }
    let mut seen = HashSet::new();
    let todo: Vec<_> = list.files.iter().filter(|(_, (id, size))| !there(id, *size) && seen.insert(id.clone())).map(|(n, (id, size))| (n.clone(), id.clone(), *size)).collect();
    let net = net()?;
    let mut all = stream::iter(todo.into_iter().map(|(name, id, size)| {
        let (net, from) = (net.clone(), list.from.clone());
        async move {
            let mut last = Ok(());
            for _ in 0..3 {
                last = fetch(&net, &from, &name, &id, size).await;
                if last.is_ok() {
                    break;
                }
            }
            last.map(|_| size)
        }
    }))
    .buffer_unordered(6);
    while let Some(r) = all.next().await {
        came(r?);
    }
    Ok(())
}

// what no list names any more goes. only files with a name like ours, whatever else lies there is left alone
pub fn tidy(keep: &[&List]) {
    let ids: HashSet<&str> = keep.iter().flat_map(|l| l.files.values().map(|f| f.0.as_str())).collect();
    let Some(all) = dir().and_then(|d| fs::read_dir(d).ok()) else { return };
    for f in all.flatten() {
        let name = f.file_name().to_string_lossy().into_owned();
        let id = name.strip_suffix(".part").unwrap_or(&name);
        if id.len() == 64 && id.bytes().all(|b| b.is_ascii_hexdigit()) && !ids.contains(name.as_str()) {
            let _ = fs::remove_file(f.path());
        }
    }
}

// what the page asks for: out of the program, or out of files/
pub struct Files<R: Runtime> {
    inside: Box<dyn Assets<R>>,
    list: Arc<List>,
}

impl<R: Runtime> Files<R> {
    pub fn new(inside: Box<dyn Assets<R>>) -> (Self, Arc<List>) {
        let list: List = inside.get(&"files.json".into()).and_then(|b| serde_json::from_slice(&b).ok()).unwrap_or_default();
        let list = Arc::new(if list.sound() { list } else { List::default() });
        (Self { inside, list: list.clone() }, list)
    }
}

impl<R: Runtime> Assets<R> for Files<R> {
    fn setup(&self, app: &App<R>) {
        self.inside.setup(app)
    }
    fn get(&self, key: &AssetKey) -> Option<Cow<'_, [u8]>> {
        let name = key.as_ref().trim_start_matches('/');
        let Some((id, size)) = self.list.files.get(name) else { return self.inside.get(key) };
        // gone or cut short, by a cleaning program or a full disk: it is fetched again
        if !there(id, *size) && !self.list.from.is_empty() {
            // on a thread of its own: this is asked from one that drives the app's own tasks, and those may not wait
            std::thread::scope(|s| {
                let _ = s.spawn(|| tauri::async_runtime::block_on(async { fetch(&net()?, &self.list.from, name, id, *size).await })).join();
            });
        }
        fs::read(dir()?.join(id)).ok().map(Cow::Owned)
    }
    fn iter(&self) -> Box<AssetsIter<'_>> {
        self.inside.iter()
    }
    fn csp_hashes(&self, html_path: &AssetKey) -> Box<dyn Iterator<Item = CspHash<'_>> + '_> {
        self.inside.csp_hashes(html_path)
    }
}

// stands in while the program's own files are handed over (main.rs)
pub struct Nothing;
impl<R: Runtime> Assets<R> for Nothing {
    fn get(&self, _: &AssetKey) -> Option<Cow<'_, [u8]>> {
        None
    }
    fn iter(&self) -> Box<AssetsIter<'_>> {
        Box::new(std::iter::empty())
    }
    fn csp_hashes(&self, _: &AssetKey) -> Box<dyn Iterator<Item = CspHash<'_>> + '_> {
        Box::new(std::iter::empty())
    }
}
