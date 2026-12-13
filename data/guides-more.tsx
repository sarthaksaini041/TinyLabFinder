import { VmPlan } from "../components/VmPlan";
import { PowerCostCalculator } from "../components/PowerCostCalculator";
import { RamUpgradePlanner } from "../components/RamUpgradePlanner";
import { BackupWindow } from "../components/BackupWindow";
import { NasMirror } from "../components/NasMirror";
import Link from "next/link";
import { ModelTable } from "../components/ModelTable";
import { hasInternalSecondEthernet, CATALOG } from "../lib/catalog";
import type { Guide } from "./guides";

// Guides written around recurring questions in r/homelab, r/selfhosted, r/Proxmox and the
// ServeTheHome forums (see improvement.md). Tables are generated from data/models.ts so
// they cannot drift from the spec pages. Anything unofficial is labelled as such.

const byGen = [...CATALOG].sort((a, b) => a.brand.localeCompare(b.brand) || a.released - b.released);
const intel = CATALOG.filter((m) => m.vendor === "Intel");
const UPDATED = "2026-09-25";

export const NEW_GUIDES: Guide[] = [
  {
    slug: "do-mini-pcs-support-64gb-ram",
    category: "upgrades",
    title: "Do Lenovo Tiny, OptiPlex Micro and EliteDesk Mini PCs support 64 GB of RAM?",
    description: "Official RAM limits for every used ThinkCentre Tiny, OptiPlex Micro and EliteDesk Mini in our database, which ones are officially 64 GB, and what owners report about running 64 GB on 32 GB-rated models.",
    updated: UPDATED,
    models: () => true,
    related: [
      { href: "/best/mini-pcs-that-support-64gb-ram", label: "Mini PCs that officially support 64 GB" },
      { href: "/guides/mini-pc-ram-upgrade", label: "Mini PC RAM upgrade guide" },
    ],
    body: () => (
      <>
        <p>
          Short answer: the newer business models are officially rated for 64 GB; most 6th–9th generation ones are officially
          rated for 32 GB. &quot;Official&quot; means the manufacturer tested and documented it. It is not a hard ceiling in every
          case: 32 GB SODIMMs became common after many of these machines launched, and owners regularly report 2 × 32 GB kits
          working in models rated for 32 GB.
        </p>
        <h2>Official maximum by model</h2>
        <ModelTable models={byGen} cols={["released", "gen", "ramType", "ram"]} caption="Official RAM limits" />
        <p className="small muted">&quot;(verify)&quot; means we could not confirm every figure against an official document; check the machine type in a listing.</p>
        <p>For the <Link href="/models/hp-elitedesk-705-g4-mini">HP EliteDesk 705 G4 Mini</Link>, HP lists 32 GB maximum. The CPU determines the documented speed: up to 2400 MT/s with AMD PRO A-series or 2666 MT/s with Ryzen.</p>
        <h2>What about 64 GB in a 32 GB-rated model?</h2>
        <p>
          Owner reports of 64 GB working are common for the Lenovo M720q/M920q and HP EliteDesk 800 G4/G5, and the model pages
          note it where we have seen it repeatedly. Treat it as unsupported: it can depend on the BIOS version and the specific
          modules, and a vendor will not help if it does not boot. If 64 GB matters, the safer choice is a model that is
          officially rated for it.
        </p>
        <h2>Tips before you buy RAM</h2>
        <ul>
          <li>These use laptop-size SODIMMs. The HP Elite Mini 800 G9 takes DDR5; everything older in this list takes DDR4.</li>
          <li>Install matched pairs for dual-channel bandwidth. A single 32 GB stick works but halves memory bandwidth.</li>
          <li>Faster modules are fine: they run at the platform&apos;s speed (e.g. DDR4-3200 runs at 2666 MT/s in an 8th/9th-gen box).</li>
          <li>Update the BIOS first if you are going above the official limit.</li>
        </ul>
      </>
    ),
  },
  {
    slug: "mini-pc-10gbe-network-card",
    category: "upgrades",
    title: "Which used mini PCs can take a 10GbE network card?",
    description: "How to add 10 Gigabit (or 2.5GbE) networking to a used 1-litre PC: which Lenovo Tiny models take a PCIe card via a riser, what else to buy, heat and card-height limits, and the alternatives.",
    updated: "2026-12-12",
    models: (m) => m.pcieSlot !== "none" || (m.lanUpgrades ?? []).length > 0,
    related: [
      { href: "/best/mini-pcs-that-support-10gbe", label: "Mini PCs that support 10GbE" },
      { href: "/guides/1gbe-vs-2-5gbe-vs-10gbe-home-server", label: "Decide whether you need 2.5GbE or 10GbE" },
      { href: "/best/mini-pcs-with-pcie-slot", label: "Mini PCs with a PCIe slot" },
      { href: "/guides/mini-pc-opnsense-pfsense-router", label: "Mini PC as an OPNsense/pfSense router" },
    ],
    body: () => (
      <>
        <p>
          No used 1-litre business PC has 10GbE built in. The reliable way to add it is a low-profile PCIe network card, and only
          a few chassis have a PCIe slot. On the Lenovo ThinkCentre Tiny models below, the slot comes from an optional riser card
          that sits where the 2.5&quot; drive would go, so you give up that bay.
        </p>
        <h2>Models with a path beyond 1 GbE</h2>
        <ModelTable
          models={CATALOG.filter((m) => (m.lanUpgrades ?? []).length > 0)}
          cols={["gen", "pcie", "network"]}
          caption="Models with a faster networking path"
        />
        <p className="small muted">&quot;Owner-reported&quot; means widely used by owners but not listed as an option by the manufacturer.</p>
        <p className="small">
          The <Link href="/models/dell-optiplex-7080-micro">Dell OptiPlex 7080 Micro</Link> is listed above for a Dell-documented 5/2.5GbE option on select configurations, not for 10GbE. Check the exact card and Dell riser/bracket shown in the model’s service links; the generic riser advice below is not a 7080 parts list.
        </p>
        <h2>What to buy</h2>
        <ul>
          <li><strong>The riser and a low-profile bracket.</strong> They are model-specific and almost never included with the PC.</li>
          <li><strong>A low-profile card.</strong> SFP+ cards (with a DAC cable or fibre module) run noticeably cooler than 10GBASE-T (RJ45) cards, which matters in a case this small with one fan.</li>
          <li><strong>Match the switch speeds.</strong> For a 2.5GbE switch, <Link href="/guides/1gbe-vs-2-5gbe-vs-10gbe-home-server#used-10gbe-card">compare the X540-T2 and X550-T2 link rates</Link> before buying either card.</li>
          <li><strong>Check card length and height</strong> against the space above the riser before you buy.</li>
        </ul>
        <h2>If your model has no PCIe slot</h2>
        <p>
          HP Elite Mini 800 G9 units can be configured from the factory with an Intel I226-V 2.5GbE port in the Flex IO position.
          For everything else, a USB 3 2.5GbE adapter is the practical option. USB 10GbE adapters exist but cost more than a
          different mini PC and are rarely worth it for a server.
        </p>
        <p><Link href="/?pcie=1">Show models with PCIe expansion in the finder →</Link></p>
      </>
    ),
  },
  {
    slug: "mini-pc-power-consumption",
    category: "buying",
    title: "Mini PC power consumption for a 24/7 home server: how to measure and reduce it",
    description: "Compare mini PC electricity costs from wall watts, active and standby schedules or meter readings. Estimate how long energy savings take to repay a higher price.",
    updated: "2026-12-12",
    models: () => true,
    related: [
      { href: "/best/low-power-mini-pc-home-server", label: "Models with a measured idle of 15 W or less" },
      { href: "/best/best-budget-mini-pc-home-server", label: "Best budget mini PCs for a first home server" },
    ],
    body: () => (
      <>
        <p>
          An idle reading is useful for comparing lightly loaded home servers. For your electricity bill, use average wall power over a typical mix of idle and active use.
          We publish a model&apos;s idle figure only with its source, configuration and method; until then the
          model page says &quot;Not measured yet&quot;. The published readings so far are collected on{" "}
          <Link href="/best/low-power-mini-pc-home-server">the low-power list</Link>.
        </p>
        <p><Link href="#power-cost">Jump to the electricity cost calculator</Link></p>
        <h2>What changes idle power</h2>
        <ul>
          <li><strong>BIOS power settings:</strong> deep CPU package C-states and PCIe ASPM enabled make the biggest difference. Some ex-office units ship with performance profiles.</li>
          <li><strong>Drives and cards:</strong> each NVMe SSD, 2.5&quot; drive and especially a 10GBASE-T card adds idle draw.</li>
          <li><strong>The operating system:</strong> Linux with <code>powertop --auto-tune</code> applied usually idles lower than a default install.</li>
          <li><strong>The power adapter:</strong> the wattage printed on the adapter is its rated output capacity, not the PC&apos;s measured consumption. CPU TDP is not whole-system wall draw either.</li>
          <li><strong>Displays and USB devices:</strong> measure headless if the server will run headless.</li>
        </ul>
        <h2>How to measure it properly</h2>
        <ol>
          <li>Use a plug-in wall meter between the adapter and the socket (this measures what you pay for).</li>
          <li>Boot into the real OS and workload (e.g. Proxmox with your VMs idle) and wait 10 minutes to settle.</li>
          <li>For an idle comparison, record a stable reading along with CPU, RAM, drives, OS, BIOS settings and mains voltage.</li>
          <li>For the bill, record total kWh over a representative day or longer with the usual drives, peripherals and workload. An idle reading on its own misses transcodes, backups and other busy periods.</li>
        </ol>
        <p>
          Measured one? <Link href="/contact">Send us the reading with those details</Link> and we will add it to the model
          page with credit, labelled as a community measurement.
        </p>
        <PowerCostCalculator />
        <h2>From watts to cost</h2>
        <p>
          Yearly energy in kWh = watts × daily hours × 365 ÷ 1,000. A continuous 1 W draw uses 8.76 kWh per year. Multiply by the per-kWh rate on your bill; a flat-rate estimate will not match a tariff that varies by time or usage. See the <a href="https://www.eia.gov/energyexplained/electricity/measuring-electricity.php">EIA guide to watts and kilowatt-hours</a>.
        </p>
        <h2>Official sources to check</h2>
        <p>
          Many of these models were ENERGY STAR certified, and the <a href="https://www.energystar.gov/productfinder/product/certified-computers" rel="nofollow noopener" target="_blank">ENERGY STAR product finder</a> lists
          an idle-state power figure measured under a standard test for specific certified configurations. It is a useful
          comparison point, but your configuration and OS will differ.
        </p>
      </>
    ),
  },
  {
    slug: "best-used-mini-pc-for-proxmox",
    category: "workloads",
    title: "Choosing a used mini PC for Proxmox: RAM, drives, NICs and clusters",
    description: "What actually matters when picking a used Lenovo Tiny, OptiPlex Micro or EliteDesk Mini as a Proxmox VE node or a small cluster: RAM ceiling, second drive, networking, vPro and quorum.",
    updated: "2026-12-12",
    models: (m) => m.totalDrives >= 2,
    related: [
      { href: "/best/best-mini-pc-for-proxmox", label: "Models that meet the Proxmox criteria" },
      { href: "/best/mini-pcs-with-two-nvme-slots", label: "Mini PCs with two NVMe slots" },
      { href: "/best/mini-pcs-with-intel-vpro-amt", label: "Mini PCs with vPro/AMT" },
    ],
    body: () => (
      <>
        <p>Proxmox VE runs on almost anything. What decides whether a mini PC is a good node is how many guests it can hold and how you will store them.</p>
        <h2>1. RAM ceiling first</h2>
        <p>RAM runs out before CPU on most home Proxmox hosts. ZFS also uses RAM for its cache. Prefer a model officially rated for 64 GB if you plan many VMs; see <Link href="/guides/do-mini-pcs-support-64gb-ram">which models support 64 GB</Link>.</p>
        <VmPlan />
        <h2>2. A second drive</h2>
        <p>
          Two drives let you mirror the VM storage or keep the OS separate. Two NVMe slots is best; one NVMe plus a 2.5&quot; SATA
          SSD is the common compromise. On Lenovo Tiny models a PCIe riser takes the 2.5&quot; bay, so you cannot have both.
        </p>
        <h2>3. Networking</h2>
        <p>
          One 1 GbE port is enough for a single node. For a cluster with shared storage or live migration, or for an OPNsense VM,
          look at <Link href="/best/mini-pcs-with-faster-than-gigabit-networking">models with a faster or second NIC path</Link>. Intel NICs (I219, I226)
          are well supported by Proxmox&apos;s kernel.
        </p>
        <h2>4. Remote management</h2>
        <p>Intel vPro/AMT on supported CPUs gives you remote console and power control for a headless node, without extra hardware.</p>
        <h2 id="two-or-three-proxmox-nodes">5. Do I need two or three Proxmox nodes?</h2>
        <p>A cluster needs a majority of its votes, called quorum, to make changes. The third vote doesn&apos;t have to come from a third mini PC.</p>
        <ul>
          <li><strong>Two nodes without a witness:</strong> both online have 2 of 2 votes. If one goes down, the other has only 1 of 2 and loses quorum.</li>
          <li><strong>Two nodes with a QDevice:</strong> an independent, reachable vote server can give the remaining node its second vote, for 2 of 3. It doesn&apos;t run your guests or hold their disks.</li>
          <li><strong>Three nodes:</strong> if one goes down, the other two can retain 2 of 3 votes without an external witness.</li>
        </ul>
        <p>Quorum alone doesn&apos;t restart a VM on another node. If that&apos;s your goal, plan for HA, access to the VM&apos;s disk, and enough spare capacity. See the <a href="https://pve.proxmox.com/pve-docs/pve-admin-guide.pdf#page=151">Proxmox quorum guide</a> or compare <Link href="/guides/proxmox-vs-docker-home-server">Proxmox and Docker for a single home server</Link>.</p>
        <h2>Models with real headroom (two NVMe, 64 GB or PCIe)</h2>
        <ModelTable
          models={CATALOG.filter((m) => m.maxThreads >= 6 && m.totalDrives >= 2 && m.ram.maxOfficialGB >= 32 && (m.storage.m2Nvme >= 2 || m.ram.maxOfficialGB >= 64 || m.pcieSlot !== "none"))}
          cols={["gen", "ram", "drives", "network", "vpro"]}
          caption="Proxmox-friendly models"
        />
      </>
    ),
  },
  {
    slug: "mini-pc-nvme-ssd-upgrade",
    category: "upgrades",
    title: "Mini PC NVMe SSD upgrade guide: slots, sizes and the 2.5\" bay",
    description: "How many NVMe SSDs each used Lenovo Tiny, OptiPlex Micro and EliteDesk Mini holds, which M.2 slots are for storage versus Wi-Fi, and what you need for the 2.5\" bay.",
    updated: "2026-12-13",
    models: () => true,
    related: [
      { href: "/guides/check-used-nvme-ssd-health", label: "Check the health of a used NVMe SSD" },
      { href: "/best/mini-pcs-with-two-nvme-slots", label: "Mini PCs with two NVMe slots" },
      { href: "/guides/mini-pc-for-nas", label: "Can a mini PC be a NAS?" },
    ],
    body: () => (
      <>
        <p>Storage is where these small machines differ most, and where listings are most often wrong.</p>
        <h2>Storage slots by model</h2>
        <p>The table counts storage slots and bays, not guaranteed simultaneous drives. <a href="#three-drive-configurations">Check what “2 + 1” means for Lenovo, Dell and HP models</a>.</p>
        <ModelTable models={byGen} cols={["released", "nvme", "drives", "pcie"]} caption="Storage slots" />
        <h3 id="three-drive-configurations">Can a “2 + 1” mini PC run three drives?</h3>
        <p>On the <Link href="/models/lenovo-thinkcentre-m920x">ThinkCentre M920x</Link>, <a href="https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920x_Tiny/ThinkCentre_M920x_Tiny_Spec.html">Lenovo lists two M.2 SSDs plus one 2.5-inch drive</a>. A PCIe card takes the space of the 2.5-inch drive.</p>
        <p>For the <Link href="/models/dell-optiplex-7080-micro">OptiPlex 7080 Micro</Link>, <a href="https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_specs/storage?guid=guid-6dd90062-b4b7-4476-96c5-8d6b318fcd83&amp;lang=en-us">Dell lists two M.2 SSDs</a> but doesn&apos;t list them together with a 2.5-inch drive. If you need all three, verify that combination on the exact unit before buying.</p>
        <p>HP lists two storage M.2 connectors and a 2.5-inch bay on the EliteDesk 800 G4 and G5 Minis. In its worldwide factory options, choosing the second M.2 excludes the 2.5-inch drive. See HP’s QuickSpecs for the <a href="https://gc3.de/files/quickspecs/qs_800G4.pdf#page=20">G4 Mini (p. 20)</a> and <a href="https://gc3.de/files/quickspecs/qs_800G5.pdf#page=21">G5 Mini (p. 21)</a>. Do not buy either for three simultaneous drives based only on connector photos.</p>
        <p>HP Japan’s specifications for the <a href="https://jp.ext.hp.com/content/dam/jp-ext-hp-com/jp/ja/ec/lib/products/desktops/spec_pdf/800g8dm_cto.pdf#page=1">EliteDesk 800 G8 Mini</a> and <a href="https://jp.ext.hp.com/content/dam/jp-ext-hp-com/jp/ja/ec/lib/products/desktops/spec_pdf/elite_mini_800_g9.pdf#page=1">Elite Mini 800 G9</a> rule out using the 2.5-inch bay alongside two M.2 SSDs (note 6 in both). For another configuration, ask the seller to show all three drives detected at the same time.</p>
        <h3>Can I add a SATA drive to an HP Elite Mini 800 G9?</h3>
        <p>First check the graphics configuration on the <Link href="/models/hp-elite-mini-800-g9">Elite Mini 800 G9</Link>. <a href="https://support.hp.com/au-en/document/ish_5868444-5868508-16">HP excludes the 2.5-inch bay on discrete-graphics models</a>. On an integrated-graphics unit, ask for an inside photo showing the SATA bracket; an M.2 drive alone is not evidence that it is fitted. For a 65 W CPU configuration, <a href="https://h20195.www2.hp.com/v2/GetPDF.aspx/c08017769.pdf#page=2">HP’s Mini QuickSpecs (p. 2)</a> call for SATA Drive Bay Kit v2 (13L70AA) when adding a second M.2 SSD or an HDD after purchase. That is the CPU rating, not the wattage on the external power brick.</p>
        <h2>What to buy</h2>
        <ul>
          <li><strong>M.2 2280 NVMe</strong> is a common size. Use a shorter 2230 or 2242 drive only if the exact model lists it for storage and has the matching mount. For example, the <Link href="/models/dell-optiplex-3080-micro">Dell OptiPlex 3080 Micro</Link> accepts a 2230 or 2280 SSD in the same storage slot.</li>
          <li><strong>The separate WLAN slot</strong> is for Wi-Fi, not an SSD. A connector or drive length marked 2230 doesn&apos;t tell you what the slot supports; check its purpose in the service manual.</li>
          <li><strong>2.5&quot; SATA:</strong> make sure the model&apos;s drive caddy and any required cable or adapter are included. Some units connect the drive to the board directly; see the <Link href="/guides/check-a-used-mini-pc-listing">used mini PC buying checklist</Link> for examples.</li>
        </ul>
        <h2 id="m75q-gen-2-ssd">ThinkCentre M75q Gen 2: should I buy a 2242 or 2280 SSD?</h2>
        <p>The <Link href="/models/lenovo-thinkcentre-m75q-gen-2">M75q Gen 2 Tiny</Link> takes one NVMe SSD, not one of each size. <a href="https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M75q_Gen_2/ThinkCentre_M75q_Gen_2_Spec.html">Lenovo’s platform storage table</a> lists a 2242 PCIe 3.0 x2 option and a 2280 PCIe 3.0 x4 option. Those are example configurations, not speed guarantees. If a listing says only “512 GB NVMe,” ask for the SSD part number and a photo of the mounting point before ordering a replacement. To keep the existing SSD and add storage, check for the separate 2.5-inch SATA bay and its mounting hardware.</p>
        <h2 id="reuse-an-m2-ssd">Can I reuse the old M.2 SSD in a USB enclosure?</h2>
        <p>Look up the part number on the removed drive to check whether it uses SATA or PCIe NVMe. Then match both that interface and the drive length to the enclosure’s specifications. A 2280 SATA drive and a 2280 NVMe drive are the same size, but an NVMe-only enclosure cannot read the SATA drive. For example, <a href="https://plugable.com/products/usbc-nvme">Plugable’s enclosure compatibility table</a> lists four lengths but supports NVMe drives only.</p>
        <h2>Common mix-ups</h2>
        <ul>
          <li>The Lenovo M920q has board footprints for a second M.2 slot, but it is populated only on the M920x. See <Link href="/compare/m920q-vs-m920x">M920q vs M920x</Link>.</li>
          <li>On Lenovo Tiny models, installing a PCIe riser uses the space of the 2.5&quot; bay.</li>
          <li>On the HP 800 G8/G9 Mini, units configured with M.2-only storage ship without the SATA drive bracket (per HP&apos;s QuickSpecs).</li>
        </ul>
      </>
    ),
  },
  {
    slug: "mini-pc-ram-upgrade",
    category: "upgrades",
    title: "Mini PC RAM upgrade guide: DDR4 vs DDR5, speeds and slots",
    description: "Which memory each used Lenovo Tiny, OptiPlex Micro and EliteDesk Mini takes (DDR4 or DDR5 SODIMM), the official maximum, speeds, and how to upgrade without wasting money.",
    updated: "2026-12-12",
    models: () => true,
    related: [{ href: "/guides/do-mini-pcs-support-64gb-ram", label: "Do these mini PCs support 64 GB?" }],
    body: () => (
      <>
        <p>Every model here has two SODIMM slots (laptop-size memory). The generation decides DDR4 or DDR5; the two are not interchangeable.</p>
        <RamUpgradePlanner />
        <h2 id="m720-tiny-vs-tower-memory">Can I reuse ThinkCentre M720 Tower RAM in an M720q Tiny?</h2>
        <p>No. Lenovo lists <a href="https://psref.lenovo.com/syspool/Sys/i_pdf/psref566.pdf#page=187">two 260-pin DDR4 SO-DIMM sockets in the M720 Tiny</a>, but <a href="https://psref.lenovo.com/syspool/Sys/i_pdf/psref566.pdf#page=213">four 288-pin DDR4 DIMM sockets in the M720 Tower</a>. The full-size Tower stick will not fit the Tiny, even if both labels say 8 GB DDR4-2666. For a used <Link href="/models/lenovo-thinkcentre-m720q">M720q Tiny</Link>, ask for the module part number and verify it is a non-ECC DDR4 SO-DIMM before buying.</p>
        <h2>Memory by model</h2>
        <ModelTable models={byGen} cols={["released", "ramType", "ram"]} caption="Memory type and limits" />
        <h2>How to upgrade sensibly</h2>
        <ol>
          <li>Check what is installed first: 2 × 8 GB leaves no free slot. If you want a matched 2 × 16 GB setup, replace both; some models also list a single 32 GB stick as an option.</li>
          <li>Buy a matched 2-module kit for dual-channel bandwidth.</li>
          <li>Speed: check the model and processor limits before buying. A compatible module may run below its advertised speed.</li>
          <li>Keep the old modules if you run a cluster: they can go into another node.</li>
        </ol>
        <p>Check the processor before buying RAM for an <Link href="/models/hp-elitedesk-705-g4-mini">HP EliteDesk 705 G4 Mini</Link>. HP lists up to 2400 MT/s with AMD PRO A-series or 2666 MT/s with Ryzen; both use DDR4 SODIMMs.</p>
      </>
    ),
  },
  {
    slug: "mini-pc-opnsense-pfsense-router",
    category: "workloads",
    title: "Using a used mini PC as an OPNsense or pfSense router",
    description: "Choose between two Ethernet ports and one port with a VLAN-capable managed switch for a used OPNsense or pfSense mini PC. Check what hardware the listing includes.",
    updated: "2026-12-12",
    models: hasInternalSecondEthernet,
    related: [
      { href: "/best/mini-pcs-for-opnsense-router", label: "Mini PCs that work as a router" },
      { href: "/guides/mini-pc-10gbe-network-card", label: "Adding a 10GbE card" },
    ],
    body: () => (
      <>
        <h2>Does a mini PC router need two Ethernet ports?</h2>
        <p>
          With an unmanaged switch, choose a mini PC with two supported physical Ethernet ports: one for WAN and one for LAN.
          Check a rear photo for both jacks. A spare-looking expansion slot is not a second port.
        </p>
        <p>
          Already have a managed switch that supports 802.1Q VLANs? A single built-in Ethernet port can carry WAN and LAN on separate tagged networks.
          This is a <a href="https://docs.netgate.com/pfsense/en/latest/multiwan/single-interface.html">router on a stick</a>: it does not add a physical port or require a USB adapter.
          Both networks share the switch-to-router link. If you do not want to configure VLAN separation, choose two physical ports instead.
        </p>
        <h2>How to add a second physical Ethernet port</h2>
        <ol>
          <li><strong>PCIe card</strong> (Lenovo Tiny riser models): a compatible dual- or quad-port NIC adds physical jacks. Check the exact card, riser and bracket.</li>
          <li><strong>Vendor module</strong> (HP Flex IO): a second Ethernet port in the chassis. Match the module version to the generation.</li>
          <li><strong>USB adapter:</strong> adds a separate physical jack. Verify the adapter chipset is supported by your firewall software before buying.</li>
        </ol>
        <h2>Models with an internal second-port option</h2>
        <p>
          The <a href="https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920x_Tiny/ThinkCentre_M920x_Tiny_Spec.PDF#page=5">M920x</a> and{" "}
          <a href="https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M90q/ThinkCentre_M90q_Spec.html">M90q Gen 1</a> list an Intel I350-T4 network card in Lenovo’s specs. Lenovo did not offer it as a factory option for the M90q Gen 1 in Europe, the Middle East or Africa (EMEA).{" "}
          <a href="https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_specs/add-in-cards?guid=guid-7b487717-fa50-460f-911e-bcd9c20cfe60&amp;lang=en-us">Dell also lists optional second GbE and 5/2.5GbE cards for the 7080 Micro</a>. Verify a second RJ45 jack in a rear photo and ask for the installed card and matching riser/bracket; not every unit has them.
        </p>
        <ModelTable models={CATALOG.filter(hasInternalSecondEthernet)} cols={["gen", "pcie", "network"]} why={(m) => m.extraNicOption ?? ""} caption="Router-friendly models" />
        <h2>Tips</h2>
        <ul>
          <li>Intel NICs have the best driver support in FreeBSD, which OPNsense and pfSense are based on.</li>
          <li>AES-NI, used for VPN throughput, is present on all the Intel Core CPUs in this list.</li>
          <li>Running the router as a Proxmox VM saves a box but means the internet goes down when you reboot the host.</li>
        </ul>
      </>
    ),
  },
  {
    slug: "mini-pc-for-nas",
    category: "workloads",
    title: "Used mini PC for NAS: Drive limits and mirror calculator",
    description: "Plan a two-drive NAS mirror. Calculate how many GB fit in a backup window at your measured speed, then check restore time against your downtime target.",
    updated: "2026-12-13",
    models: (m) => m.totalDrives >= 2,
    related: [
      { href: "/best/mini-pcs-with-two-nvme-slots", label: "Mini PCs with two NVMe slots" },
      { href: "/guides/mini-pc-nvme-ssd-upgrade", label: "NVMe upgrade guide" },
    ],
    body: () => (
      <>
        <p>
          The honest answer: a 1-litre PC makes a good small SSD NAS, not a big hard-drive NAS. The most any model here holds is
          three internal drives (two NVMe and one 2.5&quot;), and there is no room for 3.5&quot; hard drives.
        </p>
        <NasMirror />
        <BackupWindow />
        <h3>Which backup speed should I enter?</h3>
        <p>Use a comparable completed job. Divide the changed source data in decimal MB by the seconds from job start to finish. For example, 90 GB in 30 minutes is 90,000 ÷ 1,800 = <strong>50 MB/s</strong>, even if the transfer stage alone ran at 100 MB/s. At that whole-job rate, a 30-minute job window allows 90 GB. Don’t subtract setup time again. If you use the transfer-only rate instead, enter only the minutes available for copying. Use the same source-data basis for both planner inputs, not the smaller number of bytes sent after compression.</p>
        <p>Considering a faster network card? <Link href="/guides/1gbe-vs-2-5gbe-vs-10gbe-home-server#nic-upgrade">Check the Ethernet speed needed for your copy deadline</Link>. Use the data that actually crosses the network and the time left for copying, not the whole backup job.</p>
        <p>Check how your software defines its numbers: <a href="https://helpcenter.veeam.com/docs/vbr/userguide/realtime_statistics_web.html">Veeam’s backup job statistics</a> use transfer time for processing rate but report whole-job duration separately.</p>
        <p>Storing camera footage on the mirror? <Link href="/guides/used-mini-pc-for-frigate#recording-storage">Estimate continuous recording space from your cameras’ bitrates</Link> before choosing your drives.</p>
        <p>
          For example, a 1 TB SSD and a 2 TB SSD give you about 1 TB (0.91 TiB) before formatting, not 3 TB.
          For more space, check which models can take two matching data drives and still leave room for a separate boot drive.
        </p>
        <p className="small">See the <a href="https://www.truenas.com/docs/references/zfs-primer/">TrueNAS ZFS primer</a> for how mixed drive sizes and mirror failures affect a pool.</p>
        <h2>Can I use two mirrored SSDs plus a separate boot drive?</h2>
        <p>The <Link href="/models/lenovo-thinkcentre-m90q-gen-1">ThinkCentre M90q Gen 1</Link> is one documented option: <a href="https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M90q/ThinkCentre_M90q_Spec.html">Lenovo lists two M.2 SSDs together with one 2.5-inch HDD</a>. On a used unit, ask for a photo of the 2.5-inch assembly. A PCIe network card occupies that same space, so don’t budget for both.</p>
        <p>Compare that with the <Link href="/models/dell-optiplex-7080-micro">OptiPlex 7080 Micro</Link>: <a href="https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_specs/storage?guid=guid-6dd90062-b4b7-4476-96c5-8d6b318fcd83&amp;lang=en-us">Dell lists a two-M.2 configuration</a>, not a three-drive configuration. The table counts physical positions, not combinations guaranteed to work together. The HP EliteDesk 800 G4 and G5 Minis also have three positions but no factory three-drive configuration in their <Link href="/guides/mini-pc-nvme-ssd-upgrade#three-drive-configurations">worldwide storage tables</Link>.</p>
        <p><Link href="/?drives=3#finder">Find models that can run three drives together</Link>. Select “Second NIC option” in the Finder to check whether the network card leaves room for all three.</p>
        <ModelTable models={CATALOG.filter((m) => m.totalDrives >= 3)} cols={["drives", "pcie", "network"]} caption="Models with three drive positions" />
        <h2>Good fits</h2>
        <ul>
          <li>An all-SSD NAS for documents and photos, mirrored across two NVMe drives. If either drive is used, <Link href="/guides/check-used-nvme-ssd-health">read its NVMe SMART health log</Link> before adding it to the pool.</li>
          <li>A backup target or a Nextcloud / Immich server with the bulk data on SSD.</li>
          <li>A 2.5GbE or 10GbE path helps: a single SATA SSD already outruns 1 GbE.</li>
        </ul>
        <h2>The USB enclosure question</h2>
        <p>
          USB drive enclosures work for backups, but they are a compromise for a ZFS or RAID pool: USB bridges can drop drives or
          hide drive health data, which is why TrueNAS and most ZFS guides advise against USB-attached pools. For several hard
          drives, a small tower or a purpose-built NAS is the better tool; a mini PC can still run the apps next to it.
        </p>
      </>
    ),
  },
  {
    slug: "used-mini-pc-vs-n100",
    category: "buying",
    title: "Used business mini PC vs a new Intel N100 mini PC for a home server",
    description: "A used Lenovo Tiny, OptiPlex Micro or EliteDesk Mini against a new Intel N100/N150 mini PC: cores, RAM ceiling, expansion, media decoding and warranty, compared on published specs.",
    updated: UPDATED,
    models: (m) => m.vendor === "Intel",
    related: [
      { href: "/best/best-budget-mini-pc-home-server", label: "Best budget used mini PCs" },
      { href: "/which-mini-pc", label: "Which mini PC is right for me?" },
    ],
    body: () => (
      <>
        <p>
          New Intel N100/N150 boxes are the other common starting point for a home server. Both are good choices; they are good at
          different things. The N100 figures below are from <a href="https://www.intel.com/content/www/us/en/products/sku/231803/intel-processor-n100-6m-cache-up-to-3-40-ghz/specifications.html" rel="nofollow noopener" target="_blank">Intel&apos;s specification page</a>.
        </p>
        <div className="table-scroll panel" style={{ padding: 0 }}>
          <table className="grid-table">
            <thead><tr><th scope="col"></th><th scope="col">Intel N100 (new mini PC)</th><th scope="col">Typical used 1-litre business PC</th></tr></thead>
            <tbody>
              <tr><th scope="row">CPU</th><td>4 cores / 4 threads, 6 W TDP</td><td>2–14 cores, 35 W &quot;T&quot; desktop CPUs (e.g. i5-8500T: 6 cores)</td></tr>
              <tr><th scope="row">Max memory</th><td>16 GB (Intel spec), single channel</td><td>32–64 GB official, two SODIMM slots</td></tr>
              <tr><th scope="row">Media decode</th><td>Includes AV1 decode</td><td>10-bit HEVC from 7th gen; AV1 from 11th gen</td></tr>
              <tr><th scope="row">Expansion</th><td>Varies by model; many have 2.5GbE ports built in</td><td>PCIe riser on some Lenovo Tiny models; vendor NIC modules on HP</td></tr>
              <tr><th scope="row">CPU upgrade</th><td>Soldered</td><td>Socketed on most (swap to a better CPU of the same generation)</td></tr>
              <tr><th scope="row">Warranty</th><td>New, with warranty</td><td>Usually a short seller warranty</td></tr>
            </tbody>
          </table>
        </div>
        <h2>Pick the N100 if</h2>
        <ul>
          <li>You want the lowest likely idle power, built-in 2.5GbE and a warranty.</li>
          <li>Your services fit in 16 GB (Home Assistant, Pi-hole, a few containers, Jellyfin with AV1).</li>
        </ul>
        <h2>Pick a used business mini PC if</h2>
        <ul>
          <li>You need more than 16 GB of RAM for VMs, or more CPU threads.</li>
          <li>You want a PCIe slot for 10GbE or a multi-port NIC, or plan a matching three-node cluster cheaply.</li>
        </ul>
        <p>Used models that decode AV1 too: <Link href="/?media=av1">filter the finder for AV1 decode</Link>.</p>
        <p className="small muted">Intel-based used models in our database: {intel.length}.</p>
      </>
    ),
  },
  {
    slug: "tinyminimicro-model-names-explained",
    category: "buying",
    title: "Lenovo Tiny, OptiPlex Micro and EliteDesk Mini names explained (TinyMiniMicro)",
    description: "Decode the model names of used 1-litre business PCs: which Lenovo M-series, Dell OptiPlex Micro and HP EliteDesk/ProDesk Mini generations use which CPUs, and what the tiers mean.",
    updated: "2026-12-06",
    models: () => true,
    related: [{ href: "/", label: "Filter every model in the finder" }],
    body: () => (
      <>
        <p>
          &quot;TinyMiniMicro&quot; is the homelab nickname (popularised by ServeTheHome) for 1-litre business desktops: Lenovo
          ThinkCentre <em>Tiny</em>, HP EliteDesk/ProDesk <em>Mini</em> and Dell OptiPlex <em>Micro</em>. The names follow patterns
          that tell you the tier and generation.
        </p>
        <h2>Naming patterns</h2>
        <ul>
          <li><strong>Lenovo:</strong> M7xx models are the value tier and M9xx the business tier (vPro chipsets, more options), e.g. M720q vs M920q. From 2020 Lenovo switched to &quot;Gen&quot; names (M70q Gen 1, M90q Gen 1). The &quot;x&quot; suffix (M920x) marks the extended variant with a second M.2 slot and PCIe option.</li>
          <li><strong>Dell:</strong> OptiPlex 3000-series Micro is the value tier and 7000-series the business tier; the tens digit tracks the generation (7050 → 7060 → 7070 → 7080).</li>
          <li><strong>HP:</strong> ProDesk 400/600 is the value tier and EliteDesk 800 the business tier; G2, G3, G4 … is the generation. From G9 the line is called &quot;Elite Mini 800&quot;.</li>
          <li><strong>AMD versions</strong> have their own names: Lenovo M75q, HP EliteDesk 705.</li>
        </ul>
        <h2>Every model we track, by catalogued CPU generation</h2>
        <p>The table lists the CPU generations covered by our catalog, not every option a vendor shipped. For example, the <Link href="/models/lenovo-thinkcentre-m75q-gen-2">Lenovo M75q Gen 2</Link> also comes in Lenovo-listed Ryzen PRO 5000 configurations, including the 5650GE and 5750GE. Check the model page and verify the exact CPU in the listing.</p>
        <ModelTable models={byGen} cols={["released", "gen", "ramType"]} caption="CPU generations covered by our catalog" />
        <p>Looking for a specific capability? <Link href="/which-mini-pc">Answer four questions</Link> and see which of these fit.</p>
      </>
    ),
  },
];
