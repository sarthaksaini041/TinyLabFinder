import Link from "next/link";
import type { Guide } from "./guides";

const edition = "2026-12-05";
const listingChecklist = { href: "/guides/check-a-used-mini-pc-listing", label: "Used mini PC listing checklist" };
const adapter = { href: "/guides/used-mini-pc-power-adapters", label: "Match a mini PC power adapter" };
const setup = { href: "/guides/used-mini-pc-first-week", label: "First-week setup checklist" };
const backup = { href: "/guides/mini-pc-home-server-backup-checklist", label: "Home server backup checklist" };

export const DEPLOYMENT_GUIDES: Guide[] = [
  {
    slug: "proxmox-lxc-quick-sync",
    category: "workloads",
    title: "Set up Intel Quick Sync in a Proxmox LXC container",
    description: "Pass the Intel render device into a Proxmox container and verify that Plex or Jellyfin is using hardware acceleration.",
    published: "2026-12-08", updated: "2026-12-08",
    related: [
      { href: "/guides/quick-sync-generations-plex-jellyfin", label: "Check video codec support for your exact CPU" },
      { href: "/guides/jellyfin-direct-play-vs-transcoding", label: "Find out why Jellyfin is transcoding" },
    ],
    body: () => (
      <>
        <p>First confirm that the Proxmox host sees your Intel GPU. Then pass its render device into the LXC container and give the media server’s service account access to it.</p>
        <h2>Find the Intel render device on the host</h2>
        <p>Run <code>ls -l /dev/dri /dev/dri/by-path</code> on the Proxmox host. If there are several GPUs, match the render node to the Intel device before choosing its path. If no render device is present, check that the integrated GPU is enabled in firmware and that the host loaded the Intel graphics driver.</p>
        <p>Check <Link href="/guides/quick-sync-generations-plex-jellyfin">the codec support of the exact CPU</Link>. An iGPU that can decode one source format may still need CPU decoding for another.</p>
        <h2>Expose the render device to the container</h2>
        <ol>
          <li>Inside the container, use <code>getent group render</code> to look up the container’s render group ID. Confirm the media service runs with access to that group.</li>
          <li>With the container stopped, use Proxmox device passthrough to add the Intel render device. Set the group to the container’s render group and grant read and write access to the owner and group.</li>
          <li>For example, use <code>pct set CTID --dev0 path=/dev/dri/renderD128,gid=RENDER_GID,mode=0660</code> on the host. Replace <code>CTID</code>, the device path and <code>RENDER_GID</code> with the values you found. Use a free device entry if <code>dev0</code> is already in use.</li>
          <li>Start the container and confirm the render node is present and accessible to the account running the media server. If the app runs inside another container, map the device and its permissions into that container too.</li>
        </ol>
        <p>Follow the media server’s Intel driver and hardware acceleration instructions. Direct Play leaves the video stream unchanged, so <Link href="/guides/jellyfin-direct-play-vs-transcoding">force a real transcode and check playback information</Link> when validating acceleration.</p>
        <h2>Verify the workload you bought the machine for</h2>
        <p>Test a representative source file, subtitles and HDR tone mapping if you rely on them. Plex’s hardware transcoding requires Plex Pass. If the installed GPU cannot decode your source format, use the <Link href="/best/best-mini-pc-for-plex-4k">Plex and Jellyfin shortlist</Link> to compare CPU options that can.</p>
        <h2>Sources</h2>
        <ul>
          <li><a href="https://pve.proxmox.com/pve-docs/pct.1.html">Proxmox pct command and device passthrough options</a></li>
          <li><a href="https://jellyfin.org/docs/general/post-install/transcoding/hardware-acceleration/intel/">Jellyfin Intel Quick Sync setup</a></li>
          <li><a href="https://support.plex.tv/articles/115002178853-using-hardware-accelerated-streaming/">Plex hardware acceleration requirements</a></li>
        </ul>
      </>
    ),
  },
  {
    slug: "three-node-proxmox-mini-pc-cluster",
    category: "workloads",
    title: "Plan a three-node Proxmox cluster with used mini PCs",
    description: "Plan quorum, networking, guest placement, backups and failure tests before buying three used Tiny, Mini or Micro PCs for a Proxmox VE cluster.",
    published: edition, updated: "2026-12-08",
    related: [{ href: "/best/best-mini-pc-for-proxmox", label: "Ranked Proxmox mini PC picks" }, backup, setup],
    body: () => (
      <>
        <p>Choose the cluster for a problem you can describe. If your goal is to learn corosync, migration or high availability, three nodes let you see how quorum behaves when one host goes offline. If the goal is one reliable file server, a single host plus tested backups may be sufficient.</p>
        <h2 id="hardware">Choose the hardware for your budget</h2>
        <p>Price three complete nodes before committing to the cluster. For each listing, include the adapter, RAM and boot or VM storage if the seller leaves them out. Price the switch, cables and an independent backup target once for the cluster.</p>
        <div className="table-scroll" role="region" aria-label="Cluster hardware choices by budget priority" tabIndex={0}>
          <table className="grid-table">
            <caption>Example configurations to price from current listings</caption>
            <thead><tr><th scope="col">Budget priority</th><th scope="col">Three matching nodes</th><th scope="col">What to include</th></tr></thead>
            <tbody>
              <tr><th scope="row">Lowest complete cost</th><td><Link href="/models/dell-optiplex-3080-micro">OptiPlex 3080 Micro</Link></td><td>One NVMe SSD per host for local boot and guest storage, fitted memory, matching adapters and an independent backup. Compare current per-node prices in the <Link href="/best/best-used-mini-pc-under-150">under-$150 shortlist</Link>.</td></tr>
              <tr><th scope="row">Room for two SSDs</th><td><Link href="/models/hp-prodesk-600-g6-mini">ProDesk 600 G6 Mini</Link></td><td>Two NVMe drives per host if you plan a local mirror. Verify the fitted RAM, adapters and which storage hardware is present.</td></tr>
              <tr><th scope="row">Budget for expansion</th><td><Link href="/models/lenovo-thinkcentre-m90q-gen-3">ThinkCentre M90q Gen 3</Link></td><td>Allow for the exact riser, bracket, network card and suitable adapter if the lab requires an additional port. Confirm clearance in the intended configuration.</td></tr>
            </tbody>
          </table>
        </div>
        <h2 id="quorum">Give quorum a reliable network</h2>
        <p>Start with three independently reachable nodes, stable hostnames, fixed addresses or reservations, synchronized time and wired Ethernet. Proxmox VE recommends at least three nodes for reliable quorum when using high availability. A QDevice provides an additional vote in deployments that need one, such as a two-node lab, and runs on an independent system.</p>
        <p>Keep corosync latency predictable. If backups or replication can saturate the only physical link, measure latency under load and separate cluster traffic where needed. Multiple VLANs on one saturated physical link cannot create additional bandwidth.</p>
        <h2 id="capacity">Leave capacity for a node failure</h2>
        <ol>
          <li>List the VMs that must run after one node is down. Size available RAM and storage for those guests on the remaining nodes.</li>
          <li>Boot each host alone with the intended adapter, disks and memory. Save the exact hardware type and BIOS settings.</li>
          <li>Choose where guest disks live. A ZFS mirror inside one host protects against one drive failing in that mirror. Use replication or shared storage where required for the desired recovery path.</li>
          <li>Add an independent backup destination and rehearse restoring a guest to another node.</li>
        </ol>
        <h2 id="ceph">Decide whether this lab needs Ceph</h2>
        <p>Ceph replicates over the network and needs enough storage, RAM and bandwidth for normal traffic and recovery. Two internal NVMe slots can simplify local storage planning but leave few spares on a one-litre system. For a first cluster, start with local storage, separate backups and clearly understood recovery steps. Add Ceph as a deliberate learning project once the network and disk plan meet its requirements.</p>
        <h2 id="test">Practice a controlled outage</h2>
        <p>Once backups work, shut down one node and confirm quorum, guest reachability and expected recovery behavior. Verify what still depends on a single switch, storage service or outlet before relying on the cluster.</p>
        <ul>
          <li><a href="https://pve.proxmox.com/pve-docs/chapter-pvecm.html">Proxmox VE Cluster Manager documentation</a></li>
          <li><a href="https://pve.proxmox.com/pve-docs/chapter-pveceph.html">Proxmox VE Ceph documentation</a></li>
        </ul>
      </>
    ),
  },
  {
    slug: "used-mini-pc-bios-password",
    category: "buying",
    title: "Buying a used mini PC with a BIOS password",
    description: "Identify firmware locks before you buy. Ask a seller to demonstrate settings access and check manufacturer service and return options for locked units.",
    published: edition, updated: edition,
    related: [listingChecklist, setup],
    body: () => (
      <>
        <p>A used PC can boot its installed OS while firmware setup is protected. For a home server, the restrictions may prevent the boot order, virtualization or startup settings you need.</p>
        <h2>Ask for proof before paying</h2>
        <ol>
          <li>Ask for a photo or short video of the exact machine entering firmware setup. Check its model label against the listing.</li>
          <li>Ask whether the seller can change and save a harmless setting, then restore it. Opening a read-only setup screen gives less evidence.</li>
          <li>Confirm whether a boot password, a firmware setup password or a drive password is involved. These can have different service and return implications.</li>
        </ol>
        <h2>If the unit arrives locked</h2>
        <p>Use the seller’s return process when the listing promised unlocked firmware. If ownership and service documentation are available, check the manufacturer’s instructions for that exact model or contact its support team. Some locks require manufacturer service, and outcomes vary across models and password types.</p>
        <p>Keep a copy of the listing, seller messages and purchase proof. An organization’s remaining enrollment can also affect setup, so ask the seller to confirm the machine was released from management before spending time installing services.</p>
      </>
    ),
  },
  {
    slug: "used-mini-pc-power-adapters",
    category: "upgrades",
    title: "Which power adapter fits my used mini PC?",
    description: "Match the mini PC’s exact configuration, manufacturer adapter specification, voltage, connector and wattage before replacing a missing power brick.",
    published: edition, updated: edition,
    related: [listingChecklist, { href: "/guides/used-mini-pc-model-numbers", label: "Identify your machine type or product number" }, setup],
    body: () => (
      <>
        <p>Start with the machine’s label and its manufacturer parts or service documentation. The same chassis family may ship with different adapters based on CPU, graphics or expansion hardware.</p>
        <h2>Match the exact configuration</h2>
        <ol>
          <li>Record the Lenovo machine type, Dell Service Tag or HP product number from the chassis. Confirm the installed CPU and any optional card.</li>
          <li>Find the adapter specification for the exact model or configuration. Match the manufacturer-listed output voltage, connector and wattage. Check the part number when the documentation provides one.</li>
          <li>Ask for a legible photo of the adapter label and connector. Verify that the mains lead and plug suit your outlet.</li>
        </ol>
        <h2>Three common listing traps</h2>
        <dl>
          <dt>Shared family name</dt><dd>Chassis options within the same product line vary. Check the exact unit before accepting a seller’s generic compatibility claim.</dd>
          <dt>Similar tips or labels</dt><dd>Connectors that appear to fit may have different electrical requirements or identification. Use the manufacturer-approved adapter for the unit.</dd>
          <dt>Missing parts</dt><dd>Compare the price of a complete unit with the bare unit plus the correctly matched replacement adapter and lead.</dd>
        </dl>
        <p>Use the manufacturer source on the parts page for the exact model in the listing. For example, Lenovo lists several adapters for the <Link href="/models/lenovo-thinkcentre-m90q-gen-1/parts">ThinkCentre M90q Gen 1 Tiny</Link>, and the parts page links back to the model’s configuration details.</p>
      </>
    ),
  },
  {
    slug: "used-mini-pc-model-numbers",
    category: "buying",
    title: "How to read Lenovo MTM, Dell Service Tag and HP product numbers",
    description: "Use model labels, machine type, Service Tag and product number to identify a used mini PC and find the right specifications and service manual.",
    published: edition, updated: edition,
    related: [listingChecklist, adapter, { href: "/guides/tinyminimicro-model-names-explained", label: "Understand Tiny, Mini and Micro model names" }],
    body: () => (
      <>
        <p>Ask for the product label on the actual unit. A family name helps narrow the search, while the machine’s identifier points to detailed documentation and can expose a mismatch with the listing title.</p>
        <h2>Lenovo ThinkCentre Tiny</h2>
        <p>Look for the machine type and model (MTM) on the label or in setup. Search the identifier in Lenovo PSREF or Lenovo Support, then match the result to the Tiny chassis and generation in the photos.</p>
        <h2>Dell OptiPlex Micro</h2>
        <p>Enter the Service Tag on Dell Support and confirm the form factor is Micro. Some larger versions share the same model number and use different storage and expansion parts.</p>
        <h2>HP EliteDesk or ProDesk Mini</h2>
        <p>Use the product number from the label to find the machine in HP Support or QuickSpecs. Match the Desktop Mini chassis and confirm which RAM and expansion information applies to the listed configuration.</p>
        <h2>Confirm what is physically present</h2>
        <p>Factory documents describe how a unit could ship. Used hardware may have replacement memory, a different SSD or a removed option. Ask for current firmware information and photos of the exact installed parts. Keep the full serial number private when sharing identifying photos publicly.</p>
        <ul>
          <li><a href="https://psref.lenovo.com/">Lenovo Product Specifications Reference</a></li>
          <li><a href="https://www.dell.com/support/home/">Dell Support</a></li>
          <li><a href="https://support.hp.com/us-en/document/ish_2039298-1862169-16">HP guide to product and serial numbers</a></li>
        </ul>
      </>
    ),
  },
  {
    slug: "used-mini-pc-no-post",
    category: "buying",
    title: "Used mini PC won’t POST: a return-window checklist",
    description: "Distinguish no power, no display, no POST and boot-device errors. Gather evidence and run basic checks before the used mini PC return window closes.",
    published: edition, updated: edition,
    related: [listingChecklist, adapter, setup],
    body: () => (
      <>
        <p>Write down exactly what the system does when you press power. A machine with no lights, a flashing diagnostic LED, an active fan and blank video, or a boot-device error can point to different causes.</p>
        <h2>Start with the outside of the machine</h2>
        <ol>
          <li>Use a working outlet and the vendor-listed adapter for the configuration. Note whether the machine’s power LED changes.</li>
          <li>Try a known working display, direct cable and selected input. Use a built-in video output when available and remove docks or unnecessary accessories.</li>
          <li>Note any beep or LED sequence. Compare it with the service manual for the exact chassis.</li>
        </ol>
        <h2>Use the error stage to guide the next check</h2>
        <p>If firmware setup opens, the machine gets through enough hardware initialization to inspect its boot configuration. Confirm that the drive is detected and the intended boot path is selected. If the manufacturer points to memory and the seller permits opening the unit, follow the service manual for a powered-off memory check.</p>
        <h2>Protect the return option</h2>
        <p>Document the symptom before replacing parts or updating firmware. Ask the seller about the return process if the unit repeatedly fails the agreed boot or diagnostic check. If the adapter or connector is damaged, disconnect power and arrange a return or repair.</p>
        <p><a href="https://www.dell.com/support/kbdoc/en-us/000125609/resolve-no-power-no-post-no-boot-or-no-video-issues-with-your-dell-computer">Dell’s startup symptom and diagnostic guide</a></p>
      </>
    ),
  },
  {
    slug: "used-mini-pc-first-week",
    category: "buying",
    title: "Your first week with a used mini PC home server",
    description: "Use the return window to check the included hardware, unlock status, drive health, network link, real workload and restore process before a mini PC goes live.",
    published: edition, updated: "2026-12-08",
    related: [backup, { href: "/guides/check-used-nvme-ssd-health", label: "Check used SSD health" }, { href: "/guides/used-mini-pc-no-post", label: "Diagnose startup problems" }],
    body: () => (
      <>
        <p>Use the seller’s return window to confirm the unit matches the listing, test its memory and storage, and run a real workload. Save the results before moving important services onto the machine.</p>
        <h2>On arrival</h2>
        <p>Photograph the unit and adapter labels, inspect the chassis and ports, and match the CPU, RAM, SSD and included hardware to the listing. Check firmware access and reconnect power once to confirm expected startup behavior.</p>
        <h2>Before installing a workload</h2>
        <p>Run the vendor’s built-in diagnostics if available and run a bootable memory test with the RAM you intend to keep. Check the <Link href="/guides/check-used-nvme-ssd-health">SSD’s SMART health log</Link> before installing the operating system. Record the exact model, BIOS version and network settings.</p>
        <h2>During the first few days</h2>
        <p>Try a representative video, guest migration, camera recording or backup job. If a sustained workload makes the fan rattle or causes throttling, <Link href="/guides/used-mini-pc-fan-noise-thermal-paste">check the airflow and fan</Link> before buying parts. Use <code>powertop</code> on Linux to identify unexpected wakeups and measure average draw at the wall if electrical cost affected the purchase.</p>
        <h2>Before the return window closes</h2>
        <p>Run and restore a backup. Reboot the machine and make sure it returns to service. If you depend on remote startup, <Link href="/guides/wake-on-lan-used-mini-pc">test Wake-on-LAN</Link> from the power state you actually use. Document repeat faults while a return is still possible.</p>
      </>
    ),
  },
];
