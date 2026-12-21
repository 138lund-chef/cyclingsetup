export const sources = {
  ftp: "https://support.zwift.com/ftp-test-HypJnI_NH",
  zones: "https://www.trainingpeaks.com/blog/power-training-levels/",
  cassette: "https://www.sram.com/en/service/models/cs-xg-1250-d1",
  derailleur: "https://support.sram.com/hc/en-us/articles/6495408860955-What-cassette-sizes-are-compatible-with-SRAM-eTap-AXS-rear-derailleurs",
  core: "https://support.wahoofitness.com/hc/en-us/articles/28096790110354-KICKR-CORE-2-Smart-Trainer-Information-FAQ",
  coreDrivetrain: "https://support.wahoofitness.com/hc/en-us/articles/13210629753874-Drivetrain-Compatibility-for-KICKR-CORE-and-MOVE-trainers",
  suito: "https://dassets.shimano.com/content/dam/global/cg1SEHAC/manual/dealerManual/TECHNICAL_SHEET_SUITO_T_EN.pdf",
};

export const trainers = {
  core2: {
    name: "Wahoo KICKR CORE 2",
    power: "1,800 W",
    grade: "16%",
    accuracy: "±2%",
    included: "130/135 mm QR and 12 × 142/148 mm thru-axle",
    cassette: "Cassette or Zwift Cog depending on package",
    xdr: "Wahoo XDR body sold separately for conventional XDR cassettes",
    adapters: {qr: "The CORE 2 includes 130/135 mm quick-release adapters.", 142: "The CORE 2 includes 12 × 142 mm thru-axle adapters.", 148: "The CORE 2 includes 12 × 148 mm thru-axle adapters."},
    source: sources.core
  },
  suito: {
    name: "Elite Suito-T",
    power: "1,900 W at 40 km/h",
    grade: "15%",
    accuracy: "±2.5%",
    included: "130/135 mm QR and 12 × 142 mm thru-axle. 12 × 148 mm adapter sold separately.",
    cassette: "No cassette included",
    xdr: "Elite XD/XDR body sold separately (1014279)",
    adapters: {qr: "The Suito-T includes 130/135 mm quick-release adapters.", 142: "The Suito-T includes a 12 × 142 mm thru-axle adapter.", 148: "The Suito-T requires the separately sold Elite 12 × 148 mm Boost adapter (1014303)."},
    source: sources.suito
  }
};
