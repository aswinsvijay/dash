use serde::Serialize;
use std::sync::Mutex;
use std::time::Instant;
use sysinfo::{Disks, Networks, ProcessesToUpdate, System};
use tauri::State;

struct MonitorState {
    system: System,
    disks: Disks,
    networks: Networks,
    last_net_check: Instant,
}

impl MonitorState {
    fn new() -> Result<Self, String> {
        let mut system = System::new_all().map_err(|e| format!("System init failed: {e}"))?;
        system.refresh_all();
        let disks =
            Disks::new_with_refreshed_list().map_err(|e| format!("Disks init failed: {e}"))?;
        let networks = Networks::new_with_refreshed_list()
            .map_err(|e| format!("Networks init failed: {e}"))?;

        Ok(Self {
            system,
            disks,
            networks,
            last_net_check: Instant::now(),
        })
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct DiskMetric {
    name: String,
    mount_point: String,
    file_system: String,
    kind: String,
    total_bytes: u64,
    available_bytes: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ProcessMetric {
    pid: u32,
    name: String,
    cpu_usage: f32,
    memory_bytes: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct GpuMetric {
    name: String,
    usage_percent: f32,
    used_vram_bytes: u64,
    total_vram_bytes: u64,
    clock_mhz: u64,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct SystemMetrics {
    hostname: String,
    os_name: String,
    uptime_secs: u64,
    cpu_brand: String,
    physical_cores: usize,
    logical_cores: usize,
    global_cpu_usage: f32,
    cpu_frequency_mhz: u64,
    core_usages: Vec<f32>,
    total_memory: u64,
    used_memory: u64,
    available_memory: u64,
    total_swap: u64,
    used_swap: u64,
    net_rx_bytes_per_sec: f64,
    net_tx_bytes_per_sec: f64,
    disks: Vec<DiskMetric>,
    top_processes: Vec<ProcessMetric>,
    gpus: Vec<GpuMetric>
}

#[tauri::command]
fn get_system_metrics(state: State<'_, Mutex<MonitorState>>) -> Result<SystemMetrics, String> {
    let mut guard = state.lock().map_err(|_| "State lock poisoned".to_string())?;

    guard.system.refresh_cpu_all();
    guard.system.refresh_memory();
    guard
        .system
        .refresh_processes(ProcessesToUpdate::All, true);
    guard.disks.refresh(false);
    guard.networks.refresh(false);

    let elapsed = guard.last_net_check.elapsed().as_secs_f64().max(0.1);
    guard.last_net_check = Instant::now();

    let (mut total_rx, mut total_tx) = (0u64, 0u64);
    for (_iface, data) in &guard.networks {
        total_rx = total_rx.saturating_add(data.received());
        total_tx = total_tx.saturating_add(data.transmitted());
    }

    let cpus = guard.system.cpus();
    let cpu_brand = cpus
        .first()
        .map(|c| c.brand().trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "CPU".to_string());
    let cpu_frequency_mhz = cpus.first().map(|c| c.frequency()).unwrap_or(0);
    let core_usages: Vec<f32> = cpus.iter().map(|c| c.usage()).collect();

    let disks: Vec<DiskMetric> = guard
        .disks
        .iter()
        .map(|d| DiskMetric {
            name: d.name().to_string_lossy().to_string(),
            mount_point: d.mount_point().to_string_lossy().to_string(),
            file_system: d.file_system().to_string_lossy().to_string(),
            kind: format!("{:?}", d.kind()),
            total_bytes: d.total_space(),
            available_bytes: d.available_space(),
        })
        .collect();

    let mut procs: Vec<ProcessMetric> = guard
        .system
        .processes()
        .values()
        .map(|p| ProcessMetric {
            pid: p.pid().as_u32(),
            name: p.name().to_string_lossy().to_string(),
            cpu_usage: p.cpu_usage(),
            memory_bytes: p.memory(),
        })
        .collect();

    procs.sort_by(|a, b| {
        b.cpu_usage
            .partial_cmp(&a.cpu_usage)
            .unwrap_or(std::cmp::Ordering::Equal)
            .then_with(|| b.memory_bytes.cmp(&a.memory_bytes))
    });
    procs.truncate(7);

    let gpus: Vec<GpuMetric> = Vec::new();

    Ok(SystemMetrics {
        hostname: System::host_name().unwrap_or_else(|_| "Workstation".into()),
        os_name: System::long_os_version().unwrap_or_else(|_| "Windows".into()),
        uptime_secs: System::uptime().unwrap_or(0),
        cpu_brand,
        physical_cores: System::physical_core_count().unwrap_or(core_usages.len()),
        logical_cores: core_usages.len(),
        global_cpu_usage: guard.system.global_cpu_usage(),
        cpu_frequency_mhz,
        core_usages,
        total_memory: guard.system.total_memory(),
        used_memory: guard.system.used_memory(),
        available_memory: guard.system.available_memory(),
        total_swap: guard.system.total_swap(),
        used_swap: guard.system.used_swap(),
        net_rx_bytes_per_sec: (total_rx as f64) / elapsed,
        net_tx_bytes_per_sec: (total_tx as f64) / elapsed,
        disks,
        top_processes: procs,
        gpus,
    })
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let monitor_state = MonitorState::new().expect("Failed to initialize system monitor");

    tauri::Builder::default()
        .manage(Mutex::new(monitor_state))
        .invoke_handler(tauri::generate_handler![get_system_metrics])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}