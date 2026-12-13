import Link from "next/link";
import type { ReactNode } from "react";
import { ListingCostCalculator } from "../components/ListingCostCalculator";
import { MediaTable } from "../components/MediaTable";
import { MediaCheck } from "../components/MediaCheck";
import { MEDIA } from "../lib/media";
import { CATALOG, type ModelView } from "../lib/catalog";
import { NEW_GUIDES } from "./guides-more";

import { HOME_SERVER_GUIDES } from "./guides-home-server";
import { OPERATIONS_GUIDES } from "./guides-operations";
import { HARDWARE_PLANNING_GUIDES } from "./guides-hardware-planning";

export const GUIDE_CATEGORIES = {
  buying: "Buying & power",
  workloads: "Home server workloads",
  upgrades: "Parts & upgrades",
} as const;

export interface Guide {
  slug: string;
  category: keyof typeof GUIDE_CATEGORIES;
  title: string;
  description: string;
  updated: string;
  published?: string;
  body: () => ReactNode;
  /** Models this guide is relevant to (drives "Related guides" on model pages). */
  models?: (m: ModelView) => boolean;
  /** Related /best pages and guides, shown under the article. */
  related?: { href: string; label: string }[];
}

export const GUIDES: Guide[] = [
  {
    slug: "quick-sync-generations-plex-jellyfin",
    category: "workloads",
    title: "Plex and Jellyfin: check 4K codec support by mini PC CPU",
    description: "Check whether a used mini PC CPU can decode 10-bit HEVC or AV1 and encode H.264 in hardware. Verify playback separately in Plex or Jellyfin.",
    updated: "2026-12-10",
    models: (m) => m.vendor === "Intel",
    related: [{ href: "/guides/jellyfin-direct-play-vs-transcoding", label: "Diagnose Direct Play and transcoding in Jellyfin" }, { href: "/best/best-mini-pc-for-plex-4k", label: "Best used mini PCs for Plex 4K" }, { href: "/best/mini-pcs-with-av1-decode", label: "Mini PCs with AV1 decode" }, { href: "/?media=av1", label: "Filter the finder for AV1 decode" }],
    body: () => (
      <>
        <p>
          The exact CPU’s integrated graphics determines which source codecs it can decode in hardware and which output codecs it can encode. Hardware codec support by itself does not guarantee smooth 4K transcoding or a number of simultaneous streams.
        </p>
        <MediaCheck models={CATALOG.map(({ slug, name, cpus }) => ({ slug, name, cpus }))} />
        <MediaTable families={["intel-gen9", "intel-gen9.5", "intel-xe", "amd-vcn1", "amd-vcn2"]} />
        <p>Check the codec as well as the bit depth: H.264 High 10 is not HEVC Main 10. For the Intel and AMD integrated graphics listed here, <a href="https://jellyfin.org/docs/general/post-install/transcoding/hardware-acceleration/#tips-for-hardware-acceleration">Jellyfin documents a software decode path for H.264 High 10</a> when the server needs to convert the video. A compatible client can still Direct Play it.</p>
        <h2>The practical rules</h2>
        <ul>
          <li><strong>6th gen (Skylake), e.g. i5-6500T:</strong> fine for 1080p H.264. It cannot fully decode 10-bit HEVC in hardware, which is what most 4K HDR files use, so a server that has to convert those may decode on the CPU. Direct Play does not depend on the server’s video engine.</li>
          <li><strong>7th–10th gen (Kaby Lake to Comet Lake), e.g. i5-8500T, i5-10500T:</strong> hardware-decode 10-bit HEVC and VP9. This is the sweet spot on price in used 1-litre PCs. No AV1 decode.</li>
          <li><strong>11th gen and newer, e.g. i5-11500T, i5-12500T:</strong> add AV1 decode. That adds hardware decoding for AV1 sources; the listed Intel Xe families do not hardware-encode AV1.</li>
          <li><strong>AMD Ryzen PRO APUs:</strong> Jellyfin documents <a href="https://jellyfin.org/docs/general/post-install/transcoding/hardware-acceleration/amd/">VA-API and AMF setup for supported AMD hardware</a>. Codec and acceleration support depend on the GPU, generation, OS and driver.</li>
        </ul>
        <h2>Check what the server is doing first</h2>
        <dl>
          <dt><strong>Direct Play or remux?</strong></dt>
          <dd>If the display app supports the file’s video, audio, and container, it can Direct Play without video conversion. If only the container or audio is incompatible, the server can sometimes repack the file or convert just the audio. Neither alone means the video was transcoded.</dd>
          <dt><strong>Test subtitles separately</strong></dt>
          <dd>Try the same scene with subtitles off, then on. If the client cannot draw a subtitle track, such as a PGS image track, the server may have to burn it into the video. That turns an otherwise compatible stream into a video transcode.</dd>
          <dt><strong>Check hardware acceleration is actually enabled</strong></dt>
          <dd>Plex requires Plex Pass for hardware-accelerated streaming. Jellyfin does not charge for hardware acceleration, but you still need the right driver and acceleration option. If the server runs in a Linux container, follow the <a href="https://jellyfin.org/docs/general/post-install/transcoding/hardware-acceleration/">Jellyfin hardware setup</a> for GPU access and permissions.</dd>
          <dt><strong>Verify HDR separately when the client is SDR</strong></dt>
          <dd>Decoding 10-bit HEVC does not prove hardware HDR-to-SDR tone mapping works. Check <a href="https://support.plex.tv/articles/hdr-to-sdr-tone-mapping/">Plex’s tone-mapping requirements</a> for your OS and GPU, and use an HDR sample on the actual SDR client.</dd>
          <dt><strong>Confirm it during playback</strong></dt>
          <dd>Start a file that forces video conversion, then expand the stream in the Plex Dashboard. Plex shows <code>(hw)</code> beside a stage it accelerates. In Jellyfin, check playback information and the FFmpeg transcode log if hardware acceleration is unclear. See <a href="https://support.plex.tv/articles/115002178853-using-hardware-accelerated-streaming/">Plex’s hardware playback guide</a>.</dd>
        </dl>
        <h2>Listed CPUs with 10-bit HEVC hardware decode</h2>
        <ul>
          {CATALOG.filter((m) => m.hevc10).map((m) => (
            <li key={m.slug}><Link href={`/models/${m.slug}`}>{m.name}</Link> ({m.cpuList.filter((c) => MEDIA[c.igpuFamily].decode.hevc10).map((c) => c.name).join(", ")})</li>
          ))}
        </ul>
        <p><Link href="/?media=hevc10">Filter the finder to 4K HEVC-capable models →</Link></p>
      </>
    ),
  },
  {
    slug: "check-a-used-mini-pc-listing",
    category: "buying",
    title: "How to check a used mini PC listing before you buy",
    description: "A practical checklist for buying an ex-office ThinkCentre Tiny, OptiPlex Micro or EliteDesk Mini: CPU, RAM, power adapter, drive caddies, BIOS locks and fair prices.",
    updated: "2026-12-13",
    models: () => true,
    related: [
      { href: "/which-mini-pc", label: "Which mini PC is right for me? (quiz)" },
      { href: "/guides/intel-t-vs-non-t-mini-pc", label: "What Intel T-series CPUs mean for a used mini PC" },
    ],
    body: () => (
      <>
        <p>Refurbished office mini PCs are cheap because they come by the pallet. Listings are often vague, so the same model can be a bargain or a dud depending on what is actually in the box. Check these before you pay, or <a href="#listing-cost">compare the ready-to-use cost of two listings</a>.</p>
        <h2>1. The exact CPU, not &quot;Core i5&quot;</h2>
        <p>An &quot;EliteDesk 800 G3 Mini i5&quot; can be a 6th-gen i5-6500T or a 7th-gen i5-7500T. Both support hardware decoding for 8-bit HEVC (4:2:0), but only the i5-7500T supports it for 10-bit HEVC (4:2:0). That distinction matters if your server needs to convert the video; Direct Play does not require the server to decode it. See <a href="https://www.intel.com/content/www/us/en/docs/onevpl/developer-reference-media-intel-hardware/1-1/overview.html">Intel’s generation-by-generation decode tables</a>. Look for the full model number in the title, a photo of the BIOS or System Information screen, or ask the seller.</p>
        <h3 id="windows-11-eligibility">Does an OptiPlex 7050 or 7060 Micro qualify for Windows 11?</h3>
        <p>If you want a used Dell for officially supported Windows 11, start with the <Link href="/models/dell-optiplex-7060-micro">OptiPlex 7060 Micro</Link> with a verified i5-8500T rather than a <Link href="/models/dell-optiplex-7050-micro">7050 Micro</Link> listed with an i5-7500T. Dell documents the <a href="https://dl.dell.com/topicspdf/optiplex-7060-desktop_specifications3_en-us.pdf#page=11">7060’s i5-8500T</a> and the <a href="https://dl.dell.com/topicspdf/optiplex-7050-desktop_Owner%27s%20Manual_es-mx.pdf#page=23">7050’s i5-7500T</a>. Microsoft’s <a href="https://learn.microsoft.com/en-us/windows-hardware/design/minimum/supported/windows-11-25h2-supported-intel-processors">25H2 list for new OEM devices</a> includes 8th-generation Core i5 processors but not 7th-generation Core i5 processors.</p>
        <p>Dell’s <a href="https://www.dell.com/support/kbdoc/en-ap/000187485/dell-computers-tested-for-upgrade-to-windows-11">historical Windows 11 upgrade-test list</a> includes the 7060, not the 7050. It is not a guarantee for a later Windows release or a specific used unit. A 7050 can have TPM 2.0, but an installed Windows 11 desktop or a TPM screenshot alone does not establish eligibility. Check the exact machine with <a href="https://support.microsoft.com/en-gb/windows/experience/compatibility/how-to-use-the-pc-health-check-app">Microsoft PC Health Check</a> where available; confirm the CPU, TPM 2.0 and UEFI with Secure Boot capability before the return window closes.</p>
        <h2>2. RAM: how much, and in how many sticks</h2>
        <p>On a two-slot model, one 16 GB stick leaves a slot free for a compatible second stick. Two 8 GB sticks leave no free slot, so budget for replacement RAM if you need more.</p>
        <p>For an <Link href="/models/hp-elitedesk-800-g5-mini">HP EliteDesk 800 G5 Desktop Mini</Link> advertised with 16 GB, there is a trade-off: 1 × 16 GB leaves a socket free but runs in single-channel mode; 2 × 8 GB uses both sockets and runs in dual-channel mode. Mixed capacities use flex mode, not dual-channel across all memory. Check the two installed module sizes rather than relying on the total. <a href="https://h10032.www1.hp.com/ctg/Manual/c06439994.pdf#page=39">HP memory channel guide</a>.</p>
        <p>On the Dell OptiPlex <a href="https://www.dell.com/support/manuals/en-au/optiplex-3080-micro/optiplex3080_micro_specs/general-options?guid=guid-4a358253-762e-4d75-b4b9-52a5f83f9fc7&amp;lang=en-us">3080 Micro</a> and <a href="https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_specs/general-options?guid=guid-4a358253-762e-4d75-b4b9-52a5f83f9fc7&amp;lang=en-us">7080 Micro</a>, check <strong>DIMM 1 Size</strong> and <strong>DIMM 2 Size</strong> under BIOS System Information → Memory Information. If you need a screenshot, ask for just those two rows, cropped to leave out the Service Tag and other device identifiers. If a slot isn&apos;t shown, mark it unknown, not empty. Use the <Link href="/guides/mini-pc-ram-upgrade#ram-planner">Dell Micro RAM planner</Link> to see what you&apos;d need to buy.</p>
        <h2>3. Is a power adapter included?</h2>
        <p>Many ex-office lots ship without the power brick. Lenovo and HP use proprietary barrel or rectangular connectors, so budget for the correct-wattage adapter if it is missing.</p>
        <h3 id="hp-g5-usb-c-monitor-power">Can a USB-C monitor power an EliteDesk 800 G5 Mini?</h3>
        <p>For a one-cable desk, look for the 35 W Desktop Mini with the optional rear USB-C Power Delivery module. HP lists the 100 W module as <strong>6VF54AA</strong>; the regular USB-C video module is a different part. The front USB-C port can charge accessories, which does not mean it can power the PC. Before skipping the power brick, confirm the Mini has integrated rather than discrete graphics, the installed module, the monitor’s power output and a compatible cable, and ask for a working one-cable demonstration. See <a href="https://gc3.de/files/quickspecs/qs_800G5.pdf#page=10">HP’s G5 display configurations</a> and <a href="https://h20195.www2.hp.com/v2/getpdf.aspx/4AA7-5883ENW.pdf#page=2">the HP module compatibility sheet</a>.</p>
        <h2>4. Storage: what is included, and what is missing</h2>
        <ul>
          <li>&quot;No SSD&quot; or &quot;no OS&quot; listings are common and fine if priced accordingly.</li>
          <li>If an NVMe SSD is included, <Link href="/guides/check-used-nvme-ssd-health">check its SMART health during the return window</Link> before trusting it with data.</li>
          <li>For a 2.5&quot; SATA drive, ask for an inside photo showing the caddy and how it connects. Check whether the exact model uses a separate cable or a connector on the board. The Dell OptiPlex <a href="https://www.dell.com/support/manuals/en-us/optiplex-3080-micro/optiplex3080_micro_sm/installing-the-25-in-hard-drive-assembly?guid=guid-27670789-bfea-4833-b013-3d6e963e8cc0&amp;lang=en-us">3080 Micro</a> and <a href="https://www.dell.com/support/manuals/en-us/optiplex-7080-micro/optiplex7080_micro_sm/installing-the-25-in-hard-drive-assembly?guid=guid-27670789-bfea-4833-b013-3d6e963e8cc0&amp;lang=en-us">7080 Micro</a> use a slide-in assembly that mates directly with the board; don&apos;t buy a separate SATA cable for these bays.</li>
          <li>Check how many M.2 NVMe slots the model has. The <Link href="/compare/m920q-vs-m920x">M920q vs M920x</Link> mix-up is the classic mistake.</li>
        </ul>
        <h2>5. BIOS and management locks</h2>
        <p>Ex-corporate machines sometimes keep a BIOS administrator password or remote-management settings. Ask the seller to confirm the BIOS is unlocked, and avoid listings that mention a locked BIOS unless you know how to deal with it.</p>
        <h3 id="windows-organization-setup">Will Windows setup ask for the previous company’s account?</h3>
        <p>An unlocked BIOS and a working Windows desktop do not prove a PC was released from Windows Autopilot. Before paying for an ex-office PC you intend to use with Windows, ask whether the original organization deregistered the device and whether you can return it if setup still requires its account.</p>
        <p>If internet-connected Windows setup names an unfamiliar organization and requires its work account, stop before entering credentials. Ask the seller to arrange deregistration with the previous owner or return the PC within the return window. A generic Microsoft sign-in prompt alone is not the same warning, and a fresh Windows installation is not proof of deregistration. See Microsoft’s <a href="https://learn.microsoft.com/en-us/autopilot/user-driven">organization sign-in example</a> and <a href="https://learn.microsoft.com/en-us/autopilot/registration-overview#deregister-a-device">device deregistration guidance</a>.</p>
        <h2>6. Expansion parts are sold separately</h2>
        <p>PCIe risers for Lenovo Tiny models and HP Flex IO network modules are almost never included. If you need a second NIC, price the part before choosing the model.</p>
        <h3 id="m720q-wifi">Does a used ThinkCentre M720q Tiny include Wi-Fi and Bluetooth?</h3>
        <p>Not always. Lenovo sold the <Link href="/models/lenovo-thinkcentre-m720q">M720q Tiny</Link> with an internal Wi-Fi and Bluetooth card or with neither. A hole on the back isn’t proof: the rear antenna connector is optional. Ask which wireless card is installed, whether the rear antenna is included and whether Wi-Fi and Bluetooth both work without a USB dongle. If the seller can’t confirm, leave the upgrade cost unknown rather than entering zero. See <a href="https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M720_Tiny/ThinkCentre_M720_Tiny_Spec.html">Lenovo’s wireless options</a> and <a href="https://download.lenovo.com/pccbbs/pubs/m720q/html_en/en/Rear_view_%28topic%29_T0000668391.html">rear-panel diagram</a>.</p>
        <h2>7. Judge the price by configuration</h2>
        <p>Compare listings with the same CPU, RAM and storage, and include shipping. Asking prices vary a lot between countries. eBay shows <a href="https://www.ebay.com/help/buying/getting-item/selecting-shipment-method?id=4026">shipping separately from the item price</a>; <a href="https://www.ebay.com/help/buying/shipping-delivery/international-shipping-ebay?id=4057">import charges</a> can change at checkout and may be due on delivery. A <Link href="/alerts">price alert</Link> for your target price saves checking every day.</p>
        <ListingCostCalculator />
      </>
    ),
  },
  ...HARDWARE_PLANNING_GUIDES,
  ...OPERATIONS_GUIDES,
  ...HOME_SERVER_GUIDES,
  ...NEW_GUIDES,
];

export const getGuide = (slug: string) => GUIDES.find((g) => g.slug === slug);
