import { fasterThanGigabit, hasInternalSecondEthernet, hasLan, measuredIdle, type ModelView } from "../lib/catalog";

export type Criterion = {
  label: string;
  weight: number;
  method: string;
  fraction: (model: ModelView) => number;
};

const check = (label: string, weight: number, method: string, match: (model: ModelView) => boolean): Criterion =>
  ({ label, weight, method, fraction: (model) => Number(match(model)) });
const ram = (weight: number) => check("Memory headroom", weight, "Full points for a documented, undisputed 64 GB RAM ceiling.", (m) => m.confidence === "high" && !m.ram.capacityDisagreement && m.ram.maxOfficialGB >= 64);
const mirror = (weight: number) => check("NVMe storage", weight, "Full points for at least two NVMe storage slots.", (m) => m.storage.m2Nvme >= 2);
const sata = (weight: number) => check("SATA option", weight, "Full points for a documented 2.5-inch SATA bay. Check configuration restrictions.", (m) => m.storage.sata25 > 0);
const evidence = (weight: number) => check("Spec confidence", weight, "Full points when specifications have high confidence in the catalog.", (m) => m.confidence === "high");
const av1 = (weight: number) => check("AV1", weight, "Full points if a listed CPU option can decode AV1 in hardware.", (m) => m.av1);
const hevc = (weight: number) => check("HEVC", weight, "Full points if a listed CPU option can decode 10-bit HEVC in hardware.", (m) => m.hevc10);
const threads = (weight: number): Criterion => ({
  label: "CPU threads", weight, method: "Points proportional to the thread count of the largest listed CPU option, capped at 16.",
  fraction: (m) => Math.min(m.maxThreads / 16, 1),
});
const secondNic = (weight: number) => check("Second Ethernet", weight, "Full points for a recorded path to an internal second Ethernet port.", hasInternalSecondEthernet);
const tenGig = (weight: number) => check("10GbE path", weight, "Full points for a recorded 10GbE path, including labeled owner reports.", (m) => hasLan(m, "10GbE"));
const officialNic = (weight: number) => check("Vendor Ethernet option", weight, "Full points for a manufacturer-documented faster-than-gigabit option.", (m) => (m.lanUpgrades ?? []).some((u) => u.basis === "official"));
const vpro = (weight: number) => check("vPro", weight, "Full points for a documented vPro configuration. The exact unit still matters.", (m) => m.confidence === "high" && m.vpro === "some-skus");
const idle: Criterion = {
  label: "Measured idle", weight: 80, method: "For qualifying readings, each extra watt of the reported lower bound above 5 W removes one tenth of these points, up to 15 W.",
  fraction: (m) => Math.max(0, Math.min(1, (15 - (measuredIdle(m, 15)?.idleW ?? 15)) / 10)),
};

export interface UseCaseEditorial {
  criteria: Criterion[];
  costs: string;
  risk: string;
  n100: string;
  skip: (model: ModelView) => string;
}

export const USE_CASE_EDITORIAL: Record<string, UseCaseEditorial> = {
  "mini-pcs-with-two-nvme-slots": {
    criteria: [threads(30), ram(30), sata(20), evidence(20)],
    costs: "Include the second SSD and any missing screw, retainer or heatsink. If the two drives form a mirror, size it around the smaller drive and keep a separate backup.",
    risk: "Ask for a photo of both storage mounts before ordering drives. A Wi-Fi slot is a separate connector, and some drive lengths need a different mounting point.",
    n100: "Some N100 systems fit a single SSD and suit a small service host. For a two-drive design, verify the seller documents two usable storage connectors, both lengths and simultaneous use.",
    skip: (m) => m.storage.sataConfigNote ?? "Skip if you need several separately replaceable 3.5-inch bays in the same enclosure.",
  },
  "mini-pcs-with-pcie-slot": {
    criteria: [secondNic(40), mirror(30), evidence(20), threads(10)],
    costs: "Allow for the exact riser, rear bracket and the card. Check if the card changes the required power adapter or displaces a 2.5-inch drive.",
    risk: "The opening in the rear photo does not establish card compatibility. Ask for the riser part number and a photo showing card clearance with the lid closed.",
    n100: "A new N100 system can make sense if onboard ports meet the workload. Check the exact chassis for a supported expansion path before comparing it with one of these riser builds.",
    skip: (m) => m.pcieNote ? "Skip if your card or riser configuration cannot be checked against service documentation." : "Skip if your card needs a full-height bracket or more clearance than the Tiny chassis provides.",
  },
  "mini-pcs-that-support-10gbe": {
    criteria: [mirror(40), threads(30), ram(20), evidence(10)],
    costs: "Price the NIC, riser, bracket and the transceiver or DAC together. Check what your switch already supports before buying a card.",
    risk: "Owner-reported fit depends on the particular NIC. Check heat, fan clearance and OS driver support before buying a matching set for multiple nodes.",
    n100: "A new N100 system with the needed Ethernet hardware built in can avoid sourcing a matching riser. Verify its controller and ports. A product listed as 2.5GbE leaves 10GbE unaddressed.",
    skip: () => "Skip if you need manufacturer-guaranteed 10GbE or cannot confirm cooling for the card and transceiver.",
  },
  "mini-pcs-with-faster-than-gigabit-networking": {
    criteria: [officialNic(45), tenGig(25), mirror(20), evidence(10)],
    costs: "A fitted second port can avoid a separate card purchase. Check the switch, cabling and peer device before paying for extra link speed.",
    risk: "Ask whether the extra port is included in the listing and get a controller or part number. Read the documentation for your OS before choosing it.",
    n100: "For simple 2.5GbE, compare a new N100 model with a suitable controller and port already fitted. Count the available ports and confirm OS support before choosing it as a router.",
    skip: (m) => hasLan(m, "10GbE") ? "Skip the riser build if your switch and other devices top out at 1 GbE." : "Skip if the seller cannot verify the optional higher-speed controller is fitted.",
  },
  "mini-pcs-that-support-64gb-ram": {
    criteria: [evidence(35), mirror(30), threads(25), vpro(10)],
    costs: "For a two-slot machine, price a matched kit at the memory type listed for that chassis. The storage and adapter included in the listing can change the total.",
    risk: "Confirm the machine’s exact generation and the density of both memory modules. Check the source notes when manuals and datasheets differ.",
    n100: "Compare the exact N100 system’s documented memory ceiling with your guest allocations. A new unit can be a good match for a small host with modest RAM requirements.",
    skip: (m) => m.ram.type === "DDR5" ? "Skip if you already own DDR4 modules you want to reuse." : "Skip if the workload needs more than the documented memory ceiling.",
  },
  "mini-pcs-with-av1-decode": {
    criteria: [evidence(35), mirror(30), hevc(25), threads(10)],
    costs: "Check whether you actually need an AV1 transcode before paying for a newer CPU. A Direct Play client may be the smaller purchase.",
    risk: "Check the complete CPU part number and test a representative AV1 file in your player. Hardware decode covers the source video stage.",
    n100: "An N100’s hardware decoder can make it a new option for AV1 sources. Verify video acceleration in your OS, player and container setup, along with the formats you need to output.",
    skip: () => "Skip if the job requires AV1 hardware encoding. These catalog entries qualify on AV1 hardware decoding.",
  },
  "best-mini-pc-for-plex-4k": {
    criteria: [av1(45), evidence(25), mirror(20), threads(10)],
    costs: "Budget separately for media storage and any Plex Pass needed for hardware transcoding. Test your playback clients before upgrading the server.",
    risk: "Force video conversion with a representative file, then check the playback dashboard. Test HDR tone mapping and subtitle burn-in separately.",
    n100: "An N100 can suit a modest media library, especially with Direct Play. Match source codecs and test tone mapping or subtitle burn-in on the intended client before sizing the host.",
    skip: (m) => m.av1 ? "Skip if you need a verified number of simultaneous 4K streams or hardware AV1 encoding." : "Skip if your library often needs AV1 hardware decoding.",
  },
  "best-mini-pc-for-proxmox": {
    criteria: [ram(35), mirror(30), threads(20), vpro(10), evidence(5)],
    costs: "Price the intended RAM, VM storage and a backup destination before comparing hosts. A cluster also needs capacity to run guests while a node is down.",
    risk: "Check the installed RAM arrangement and obtain a BIOS photo before paying. If you plan passthrough, confirm the exact hardware and IOMMU grouping.",
    n100: "An N100 can suit a small guest or container host. Compare documented RAM limits, storage slots and what you can service independently before committing to several identical nodes.",
    skip: (m) => m.storage.m2Nvme < 2 ? "Skip if two internal NVMe drives are a requirement for your VM pool." : "Skip if you need ECC or a verified PCIe passthrough arrangement.",
  },
  "mini-pcs-for-opnsense-router": {
    criteria: [officialNic(35), tenGig(30), evidence(20), threads(15)],
    costs: "Include the matched internal NIC/module, any riser or bracket, and enough ports on the downstream switch.",
    risk: "Check the Ethernet controller against your firewall OS before committing. Port count and headline speed do not establish routing, VPN or IDS performance.",
    n100: "Compare an N100 appliance with two Ethernet ports already installed if a riser build is more work than the lab needs. Verify controller and driver support and compare performance for your firewall rules.",
    skip: () => "Skip if the listing and module documentation leave the WAN and LAN interfaces uncertain.",
  },
  "best-budget-mini-pc-home-server": {
    criteria: [evidence(35), mirror(25), threads(25), sata(15)],
    costs: "Compare complete systems with the same RAM and SSD. Add the price of a missing adapter or caddy before deciding which listing is cheaper.",
    risk: "The age filter is a shortlist for a first server. Verify the exact CPU and check current listings or a firm-budget page before spending.",
    n100: "Compare the full price of an N100 system with its warranty against the used node’s checkout price and any missing parts. A complete used listing is the fairest comparison.",
    skip: (m) => m.storage.m2Nvme > 1 ? "Skip if you need AV1 hardware decoding or a newer platform for heavier VMs." : "Skip if your storage plan needs an internal NVMe mirror.",
  },
  "mini-pcs-with-intel-vpro-amt": {
    criteria: [evidence(35), threads(25), mirror(20), ram(20)],
    costs: "Include a monitor or other local console for initial setup. Confirm any remote access feature is available in the exact CPU and BIOS combination.",
    risk: "Ask the seller to demonstrate that you can enter firmware setup and access the AMT configuration. Keep the management interface on a trusted network.",
    n100: "An N100 can be useful for light hosted services, but remote firmware access is a separate buying requirement. Check for an explicitly documented out-of-band management feature.",
    skip: () => "Skip if the seller only shows a sticker and cannot confirm the CPU and provisionable management firmware.",
  },
  "low-power-mini-pc-home-server": {
    criteria: [idle, evidence(10), mirror(10)],
    costs: "Multiply the measured average watts by your hours of use, divide by 1,000 and multiply by your electricity rate. A higher purchase price can erase modest energy savings.",
    risk: "Compare the drives, network cards and idle conditions in the cited test with the machine you will run. Measure your own system at the wall during the return window.",
    n100: "Compare sourced wall measurements from similar N100 configurations before using energy costs to choose. The CPU power rating cannot tell you the loaded or idle draw of the whole system.",
    skip: () => "Skip if the tested configuration and workload are too different from yours to guide an electricity estimate.",
  },
};

export const BUDGET_CRITERIA = [evidence(35), hevc(25), mirror(20), threads(20)];
export const budgetOptions = [
  { cap: 100, label: "Under $100", context: "At this cap, prefer a complete system for a single light service. A listing that omits the adapter or internal storage can consume the remaining budget before the server boots.", costs: "Set aside money for an adapter and boot SSD before comparing individual listings. Check shipping to your address.", risk: "Ask the seller for a BIOS photo and a photo of the included adapter. Check returns before buying an older off-lease system." },
  { cap: 150, label: "Under $150", context: "Look for an off-lease system with enough included memory and a usable SSD for Home Assistant, DNS or a small container host. Check whether a two-drive setup fits the configuration you are buying.", costs: "Compare memory already installed and the price of the kit you would buy later. A higher asking price can include both the SSD and caddy.", risk: "Two machines with the same chassis name can have different CPUs. Confirm the exact chip, free memory slots and the parts fitted to the storage bay." },
  { cap: 200, label: "Under $200", context: "Decide whether this node will serve media or host several guests before opening listings. Hardware codec support and official memory headroom solve different problems.", costs: "Reserve some of the cap for the memory and storage needed by your workload. Compare against a complete newer mini PC at its checkout price.", risk: "Ask for the board or chassis label when the listing claims dual NVMe or an optional second Ethernet port. Verify the exact configuration before buying the extra parts." },
  { cap: 300, label: "Under $300", context: "At this cap, compare the cost of a fully equipped used node with a new compact system and its warranty. Pay for the specific storage, networking or codec capability the deployment requires.", costs: "Total the node, chosen storage, RAM and any NIC hardware. Include backup storage if this is the first server in the house.", risk: "Validate BIOS access, seller returns and included modules. If the build needs a PCIe riser or vendor Ethernet kit, price the exact part before committing." },
] as const;
