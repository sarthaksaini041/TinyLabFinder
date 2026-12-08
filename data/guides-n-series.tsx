import Link from "next/link";
import type { Guide } from "./guides";

const checked = "2026-12-08";
const n100Specs = "https://www.intel.com/content/www/us/en/products/sku/231803/intel-processor-n100-6m-cache-up-to-3-40-ghz/specifications.html";
const n150Specs = "https://www.intel.com/content/www/us/en/products/sku/241636/intel-processor-n150-6m-cache-up-to-3-60-ghz/specifications.html";
const intelCodecSupport = "https://github.com/intel/media-driver#decodingencoding-features";

function ComparisonTable({ model, rows }: { model: string; rows: [feature: string, used: string, nSeries: string][] }) {
  const caption = `${model} compared with Intel N100 and N150 mini PCs`;
  return (
    <div className="table-scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className="grid-table">
        <caption>{caption}</caption>
        <thead>
          <tr><th scope="col">Feature</th><th scope="col">{model}</th><th scope="col">Intel N100 or N150</th></tr>
        </thead>
        <tbody>
          {rows.map(([feature, used, nSeries]) => (
            <tr key={feature}><th scope="row">{feature}</th><td>{used}</td><td>{nSeries}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Sources({ hardwareUrl, hardwareLabel }: { hardwareUrl: string; hardwareLabel: string }) {
  return (
    <p>
      Sources checked <time dateTime={checked}>December 8, 2026</time>. <a href={hardwareUrl}>{hardwareLabel}</a>,{" "}
      <a href={n100Specs}>Intel N100 specifications</a>,{" "}
      <a href={n150Specs}>Intel N150 specifications</a>.
    </p>
  );
}

export const N_SERIES_GUIDES: Guide[] = [
  {
    slug: "dell-optiplex-7080-micro-vs-n100",
    category: "buying",
    title: "Dell OptiPlex 7080 Micro vs Intel N100 or N150",
    description: "Compare the 7080 Micro’s two NVMe positions and 64 GB RAM ceiling with an N100 or N150 mini PC for Proxmox, file storage and Jellyfin.",
    published: checked,
    updated: checked,
    models: (model) => model.slug === "dell-optiplex-7080-micro",
    body: () => (
      <>
        <p>
          Choose the <Link href="/models/dell-optiplex-7080-micro">OptiPlex 7080 Micro</Link> if you plan to keep VM disks and data on separate internal SSDs and expect guests to take you past 16 GB. An N100 or N150 mini PC can make more sense for a small host with a single drive and one or two light services.
        </p>
        <ComparisonTable model="OptiPlex 7080 Micro" rows={[
          ["Example CPU", "Core i5-10500T, 6 cores / 12 threads", "4 cores / 4 threads on either processor"],
          ["Official RAM limit", "64 GB DDR4 across two SO-DIMMs", "16 GB, single channel"],
          ["NVMe positions", "One 2230/2280 and one 2280-only", "Check the finished system"],
        ]} />
        <h2>Budget RAM and drives together for Proxmox</h2>
        <p>
          A 7080 Micro with an i5-10500T has six cores and 12 threads. Dell documents up to 64 GB across two DDR4 SO-DIMM slots. Both N-series processors have four cores and four threads with a 16 GB Intel memory specification. Add the memory for your intended guests and leave room for the host before choosing a box. The <Link href="/guides/best-used-mini-pc-for-proxmox">Proxmox hardware guide</Link> walks through that sizing decision.
        </p>
        <p>
          The Dell has two storage M.2 slots. One accepts a 2230 or 2280 NVMe drive and the other accepts 2280. If you also plan to install a 2.5-inch SATA drive, ask for the slide-in assembly that mates with the motherboard. Check <Link href="/models/dell-optiplex-7080-micro/parts">the 7080 Micro parts guide</Link> for the drive layout and adapter options. For an N-series box, count the actual drive positions in the exact seller configuration before ordering SSDs.
        </p>
        <h2>Check your source codecs if this is a media server</h2>
        <p>
          The Core i5-10500T and i7-10700T can decode 10-bit HEVC in hardware. Their integrated graphics lack AV1 hardware decode. N100 and N150 graphics can decode AV1 in hardware. If the media server is your main workload, use the <Link href="/guides/jellyfin-direct-play-vs-transcoding">Jellyfin playback checks</Link> to find out whether your clients force video conversion. See the <a href={intelCodecSupport}>Intel codec support table</a>.
        </p>
        <Sources hardwareUrl="https://dl.dell.com/topics/pdf/optiplex-7080-desktop_owners-manual2_en-us.pdf" hardwareLabel="Dell OptiPlex 7080 Micro Setup and Specifications" />
      </>
    ),
  },
  {
    slug: "lenovo-thinkcentre-m720q-vs-n100",
    category: "buying",
    title: "Lenovo ThinkCentre M720q Tiny vs Intel N100 or N150",
    description: "Choose between the M720q’s add-in Ethernet path and a finished N100 or N150 appliance for OPNsense or pfSense.",
    published: checked,
    updated: checked,
    models: (model) => model.slug === "lenovo-thinkcentre-m720q",
    body: () => (
      <>
        <p>
          Choose a <Link href="/models/lenovo-thinkcentre-m720q">ThinkCentre M720q Tiny</Link> when you already know which low-profile network card you want and can source the matching Lenovo riser and bracket. For a router build that just needs two fast Ethernet ports, an N100 or N150 appliance with both ports fitted can save you from sourcing several parts.
        </p>
        <ComparisonTable model="ThinkCentre M720q Tiny" rows={[
          ["Ethernet", "Built-in 1 GbE, with a low-profile add-in card via Lenovo riser", "Check fitted port count, speed and controllers"],
          ["Drive space with an add-in NIC", "One M.2 NVMe. The riser card occupies the 2.5-inch bay space.", "Drive layout varies by appliance"],
          ["Official RAM limit", "32 GB DDR4 across two SO-DIMMs", "16 GB, single channel"],
        ]} />
        <h2>The network card uses the 2.5-inch drive space</h2>
        <p>
          The M720q has built-in Gigabit Ethernet and a PCIe riser path for a low-profile card. The riser card takes the space of the 2.5-inch drive bay, leaving the NVMe slot as your internal storage path. Verify the card and bracket fit before you order. If you need 10GbE, see the <Link href="/guides/mini-pc-10gbe-network-card">PCIe network card fit checks</Link> and allow for cooling and switch compatibility.
        </p>
        <h2>Check the N-series appliance’s Ethernet controllers</h2>
        <p>
          Ask for the controller model and speed of each RJ45 port, then check driver support in your intended firewall version. Test sustained throughput with the VPN or traffic inspection features you expect to use. The <Link href="/guides/mini-pc-opnsense-pfsense-router">mini PC router guide</Link> explains how to plan WAN and LAN interfaces.
        </p>
        <p>
          If the same box will also run guests, the M720q has two DDR4 SO-DIMM slots and a 32 GB Lenovo specification. Both N-series processors have a 16 GB Intel memory specification. Compare the complete build with the card, riser, SSD and <Link href="/guides/used-mini-pc-power-adapters">correct Lenovo adapter</Link> included.
        </p>
        <Sources hardwareUrl="https://download.lenovo.com/pccbbs/thinkcentre_pdf/m720q_ughmm_en.pdf" hardwareLabel="Lenovo M720q User Guide and Hardware Maintenance Manual" />
      </>
    ),
  },
  {
    slug: "lenovo-thinkcentre-m920q-vs-n100",
    category: "buying",
    title: "Lenovo ThinkCentre M920q Tiny vs Intel N100 or N150",
    description: "Compare M920q configurations with vPro or a second drive against a new N100 or N150 node for a remote or headless home lab.",
    published: checked,
    updated: checked,
    models: (model) => model.slug === "lenovo-thinkcentre-m920q",
    body: () => (
      <>
        <p>
          Consider the <Link href="/models/lenovo-thinkcentre-m920q">ThinkCentre M920q Tiny</Link> for a headless node if you can verify a vPro-capable configuration and plan to use Intel AMT for remote management. A new N100 or N150 unit can suit a node you can reach easily or manage through its operating system, provided its installed memory and storage cover your services.
        </p>
        <ComparisonTable model="ThinkCentre M920q Tiny" rows={[
          ["Remote management", "Intel AMT on supported vPro configurations", "Check the finished system for preboot management"],
          ["Official RAM limit", "32 GB DDR4 across two SO-DIMMs", "16 GB, single channel"],
          ["Internal storage", "One NVMe slot and one 2.5-inch SATA bay. A riser card uses the SATA bay space.", "Check fitted drive positions"],
        ]} />
        <h2>Verify the AMT configuration before buying</h2>
        <p>
          The M920q has Lenovo’s Q370 platform with Intel I219-LM Ethernet. AMT availability depends on the fitted vPro configuration. Ask the seller for the full processor model and a firmware photo showing the management options and confirm the setup password is cleared. Use the <Link href="/guides/used-mini-pc-bios-password">used PC BIOS password guide</Link> to check what you can actually change. Set up remote access on a trusted management network and test it while you still have local access.
        </p>
        <h2>Plan guest storage around one NVMe slot</h2>
        <p>
          The M920q has one NVMe slot and one 2.5-inch SATA bay. Lenovo documents up to 32 GB DDR4, compared with Intel’s 16 GB specification for either N-series CPU. For boot and data on separate drives, verify the SATA mounting parts. If you need two NVMe drives, check the <Link href="/compare/m920q-vs-m920x">M920q and M920x slot comparison</Link> before buying a similarly named machine.
        </p>
        <p>
          If you are buying several nodes, write down which ones need remote management and how you will reach the others after a failed boot. The <Link href="/guides/three-node-proxmox-mini-pc-cluster">three-node Proxmox planning guide</Link> covers networking and storage decisions that affect the entire cluster.
        </p>
        <Sources hardwareUrl="https://download.lenovo.com/pccbbs/thinkcentre_pdf/m920q_ughmm_en.pdf" hardwareLabel="Lenovo M920q User Guide and Hardware Maintenance Manual" />
      </>
    ),
  },
  {
    slug: "hp-elite-mini-800-g9-vs-n100",
    category: "buying",
    title: "HP Elite Mini 800 G9 vs Intel N100 or N150",
    description: "Compare the HP 800 G9’s DDR5 capacity, two NVMe slots and AV1 decode with N100 and N150 mini PCs for mixed media and VM workloads.",
    published: checked,
    updated: checked,
    models: (model) => model.slug === "hp-elite-mini-800-g9",
    body: () => (
      <>
        <p>
          Buy the <Link href="/models/hp-elite-mini-800-g9">Elite Mini 800 G9</Link> if you want one box for a media server with AV1 hardware decode and a group of memory-hungry guests or services. For a dedicated Plex or Jellyfin host with its library on a NAS, an N100 or N150 box may already cover the hardware decode formats you need.
        </p>
        <ComparisonTable model="Elite Mini 800 G9" rows={[
          ["Official RAM limit", "64 GB DDR5 across two SO-DIMMs", "16 GB, single channel"],
          ["AV1 hardware decode", "Supported on the listed 12th- and 13th-gen CPUs", "Supported on both processors"],
          ["2.5GbE", "Intel I226-V Flex IO factory option", "Check fitted ports and controllers"],
        ]} />
        <h2>Choose the HP for services you will run alongside media</h2>
        <p>
          HP documents 64 GB across two DDR5 SO-DIMM slots. The N100 and N150 each have four cores and four threads and a published 16 GB memory maximum. An 800 G9 with a Core i5-12500T offers six cores and 12 threads. Estimate memory for the hypervisor and all active guests, and include compatible DDR5 modules in the build cost if the used HP is bare. Check the <Link href="/guides/mini-pc-ram-upgrade">mini PC RAM guide</Link> before reusing existing modules.
        </p>
        <h2>Verify the hardware you will connect</h2>
        <p>
          The HP has two NVMe storage slots. If your media lives on a NAS and you want faster Ethernet, the G9’s Intel I226-V 2.5GbE Flex IO port was a factory option. Ask for a photo of the actual rear panel and confirmation that the port works. See the <Link href="/guides/hp-flex-io-mini-compatibility">HP Flex IO compatibility guide</Link> before shopping for a module. Check the port and SSD layout of the exact N-series box you are comparing.
        </p>
        <p>
          The HP’s listed 12th- and 13th-gen graphics and both N-series processors can decode AV1 in hardware. Check your actual media stack, including driver support and client playback, through the <Link href="/guides/quick-sync-generations-plex-jellyfin">Plex and Jellyfin codec guide</Link>. See the <a href={intelCodecSupport}>Intel codec support table</a>.
        </p>
        <Sources hardwareUrl="https://h20195.www2.hp.com/v2/GetPDF.aspx/c08017769.pdf" hardwareLabel="HP Elite Series 800 G9 QuickSpecs" />
      </>
    ),
  },
  {
    slug: "dell-optiplex-7050-micro-vs-n100",
    category: "buying",
    title: "Dell OptiPlex 7050 Micro vs Intel N100 or N150",
    description: "Check the 7050 Micro’s exact CPU before buying. Compare 6th- and 7th-gen media support, two-drive storage and RAM against a new N-series box.",
    published: checked,
    updated: checked,
    models: (model) => model.slug === "dell-optiplex-7050-micro",
    body: () => (
      <>
        <p>
          Pick an N100 or N150 for a dedicated media box if you need hardware AV1 decode or the seller cannot confirm which CPU is inside the 7050. Consider the <Link href="/models/dell-optiplex-7050-micro">OptiPlex 7050 Micro</Link> as a budget utility host when a complete listing comes with the RAM, drive mounts and adapter you need.
        </p>
        <ComparisonTable model="OptiPlex 7050 Micro" rows={[
          ["10-bit HEVC hardware decode", "Core i5-7500T or i7-7700T. The i5-6500T lacks full hardware decode.", "Supported on both processors"],
          ["AV1 hardware decode", "Unavailable on the listed Dell CPU options", "Supported on both processors"],
          ["Official RAM limit", "32 GB DDR4 across two SO-DIMMs", "16 GB, single channel"],
        ]} />
        <h2>The i5-6500T and i5-7500T have different video engines</h2>
        <p>
          Both CPUs may appear under a listing titled “7050 Micro Core i5.” The 6th-gen Core i5-6500T lacks full 10-bit HEVC hardware decode. The 7th-gen Core i5-7500T and Core i7-7700T can decode 10-bit HEVC in hardware. All three lack AV1 hardware decode. Ask for a screenshot of the fitted CPU and use the <Link href="/guides/quick-sync-generations-plex-jellyfin">codec checker</Link> if your clients frequently force transcoding. See the <a href={intelCodecSupport}>Intel codec support table</a>.
        </p>
        <h2>Price the whole build if you need two drives</h2>
        <p>
          Dell documents up to 32 GB across two DDR4 SO-DIMM slots, one M.2 NVMe drive position and a 2.5-inch SATA bay. That can be useful for a utility host with a separate data drive. Intel lists 16 GB for either N-series CPU, and fitted storage varies by manufacturer. On the Dell, ask for a photo of the SATA mounting hardware, verify the adapter and include any parts you need in the purchase total. Use the <Link href="/guides/check-a-used-mini-pc-listing">used listing checklist</Link> to assess a complete offer.
        </p>
        <p>
          When reusing a 7050, test a representative file and confirm what the server does. A compatible client can play a file directly regardless of the server’s video decoder. The <Link href="/guides/jellyfin-direct-play-vs-transcoding">Jellyfin playback guide</Link> explains how to tell if video conversion is involved.
        </p>
        <Sources hardwareUrl="https://dl.dell.com/topics/pdf/optiplex-7050-desktop_owners-manual_en-us.pdf" hardwareLabel="Dell OptiPlex 7050 Owner’s Manual" />
      </>
    ),
  },
];
