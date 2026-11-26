require("dotenv").config();
const { sequelize, User, Case, CaseParty, Hearing, Message, StatusLog } = require("../models");

const day = (offset) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

async function seed() {
  await sequelize.sync({ force: true });
  const pw = "password123";

  const admin = await User.create({ name: "Firm Admin", email: "admin@firm.com", password_hash: pw, role: "admin" });
  const asha = await User.create({ name: "Asha Mehta", email: "lawyer@firm.com", password_hash: pw, role: "lawyer" });
  const vikram = await User.create({ name: "Vikram Rao", email: "vikram@firm.com", password_hash: pw, role: "lawyer" });
  const rohan = await User.create({ name: "Rohan Kapoor", email: "client@example.com", password_hash: pw, role: "client" });
  const neha = await User.create({ name: "Neha Singh", email: "neha@example.com", password_hash: pw, role: "client" });

  const specs = [
    { n: "CIV-2026-001", t: "Kapoor vs. Sharma - Property Dispute", type: "civil", court: "Delhi High Court", j: "Delhi", s: "hearing_scheduled", c: rohan, l: asha, f: -90 },
    { n: "CRM-2026-014", t: "State vs. Mehra - Cheque Bounce", type: "criminal", court: "Saket District Court", j: "Delhi", s: "in_progress", c: neha, l: asha, f: -60 },
    { n: "FAM-2026-007", t: "Singh Custody Petition", type: "family", court: "Family Court, Patiala House", j: "Delhi", s: "judgment_reserved", c: neha, l: vikram, f: -150 },
    { n: "COR-2026-022", t: "Kapoor Textiles - Contract Breach", type: "corporate", court: "NCLT Delhi", j: "Delhi", s: "filed", c: rohan, l: vikram, f: -10 }
  ];

  const cases = [];
  for (const x of specs) {
    const c = await Case.create({
      case_number: x.n, title: x.t, case_type: x.type, court: x.court, jurisdiction: x.j, status: x.s,
      description: `${x.t}. Matter filed in ${x.court}.`, filed_date: day(x.f), client_id: x.c.id, lead_lawyer_id: x.l.id
    });
    await StatusLog.create({ case_id: c.id, old_status: null, new_status: "filed", changed_by: x.l.id, note: "Case created" });
    if (x.s !== "filed") {
      await StatusLog.create({ case_id: c.id, old_status: "filed", new_status: x.s, changed_by: x.l.id, note: "Status updated" });
    }
    cases.push(c);
  }

  await CaseParty.bulkCreate([
    { case_id: cases[0].id, party_name: "Mr. Anil Sharma", role: "opposing_party" },
    { case_id: cases[0].id, party_name: "Adv. R. Gupta", role: "opposing_counsel" },
    { case_id: cases[1].id, party_name: "Mr. Dev Mehra", role: "opposing_party" }
  ]);

  await Hearing.bulkCreate([
    { case_id: cases[0].id, hearing_date: day(3), hearing_time: "11:00", court_room: "Court Room 4", judge_name: "Justice Verma", purpose: "Arguments", created_by: asha.id },
    { case_id: cases[0].id, hearing_date: day(-20), hearing_time: "10:30", court_room: "Court Room 4", judge_name: "Justice Verma", purpose: "Evidence", status: "completed", outcome: "Evidence recorded; matter listed for arguments.", created_by: asha.id },
    { case_id: cases[1].id, hearing_date: day(9), hearing_time: "14:00", court_room: "Court Room 12", judge_name: "Judge Iyer", purpose: "Framing of charges", created_by: asha.id },
    { case_id: cases[2].id, hearing_date: day(15), hearing_time: "12:15", court_room: "Court Room 2", judge_name: "Judge Banerjee", purpose: "Judgment", created_by: vikram.id }
  ]);

  await Message.bulkCreate([
    { case_id: cases[0].id, sender_id: asha.id, body: "Hi Rohan, the next hearing is set for arguments. Please keep the original sale deed ready." },
    { case_id: cases[0].id, sender_id: rohan.id, body: "Thanks Asha. I will bring it to your office on Monday." }
  ]);

  console.log("\nSeed complete. Demo accounts (password: password123):");
  console.log("  admin   admin@firm.com");
  console.log("  lawyer  lawyer@firm.com   (Asha Mehta)");
  console.log("  lawyer  vikram@firm.com   (Vikram Rao)");
  console.log("  client  client@example.com (Rohan Kapoor)");
  console.log("  client  neha@example.com   (Neha Singh)\n");
  process.exit(0);
}

seed().catch((e) => { console.error(e); process.exit(1); });
