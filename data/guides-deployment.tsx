import Link from "next/link";
import type { Guide } from "./guides";

const edition = "2026-12-05";
const listingChecklist = { href: "/guides/check-a-used-mini-pc-listing", label: "Used mini PC listing checklist" };
const adapter = { href: "/guides/used-mini-pc-power-adapters", label: "Match a mini PC power adapter" };
const setup = { href: "/guides/used-mini-pc-first-week", label: "First-week setup checklist" };
const backup = { href: "/guides/mini-pc-home-server-backup-checklist", label: "Home server backup checklist" };

export const DEPLOYMENT_GUIDES: Guide[] = [
  {
    slug: "three-node-proxmox-mini-pc-cluster",
    category: "workloads",
    title: "Plan a three-node Proxmox cluster with used mini PCs",
    description: "Plan quorum, networking, guest placement, backups and failure tests before buying three used Tiny, Mini or Micro PCs for a Proxmox VE cluster.",
    published: edition, updated: edition,
    related: [{ href: "/best/best-mini-pc-for-proxmox", label: "Ranked Proxmox mini PC picks" }, backup, setup],
    body: () => (
      <>
        <p>Choose the cluster for a problem you can describe. If your goal is to learn corosync, migration or high availability, three nodes let you see how quorum behaves when one host goes offline. If the goal is one reliable file server, a single host plus tested backups may be sufficient.</p>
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
    published: edition, updated: edition,
    related: [backup, { href: "/guides/check-used-nvme-ssd-health", label: "Check used SSD health" }, { href: "/guides/used-mini-pc-no-post", label: "Diagnose startup problems" }],
    body: () => (
      <>
        <h2>On arrival</h2>
        <p>Photograph the unit and adapter labels, inspect the chassis and ports, and match the CPU, RAM, SSD and included hardware to the listing. Check firmware access and reconnect power once to confirm expected startup behavior.</p>
        <h2>Before installing a workload</h2>
        <p>Check the storage health counters and run the system’s built-in diagnostics when available. Install the operating system on storage you have verified. Record the exact model, BIOS version and network settings. Use the vendor’s update instructions before changing firmware.</p>
        <h2>During the first few days</h2>
        <p>Test the service you bought the machine to run. Try a representative video, guest migration, camera recording or backup job. Watch for thermal throttling, link drops and storage errors. If electrical cost affected the choice, measure average draw at the wall during idle and ordinary use.</p>
        <h2>Before the return window closes</h2>
        <p>Run and restore a backup. Reboot the machine and make sure it returns to service. Compare any faults with the seller’s terms while a return is still possible. Document your results so a later disk or network fault has a baseline.</p>
      </>
    ),
  },
];
