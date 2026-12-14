import type { Project } from './types'
import { sha256, bytesOf } from '../../lib/shell'

// Training case at the Vindhya Regional Cyber Forensic Laboratory, an invented state lab. A USB stick seized in an
// invented invoice-fraud complaint is examined. "Binary" evidence is kept tiny: each file holds only characters
// 0-255, which the lab shell treats as raw bytes, so file, xxd, strings and sha256sum behave as on real files.
// scripts/check_projects.ts proves each ticket can be solved in the lab terminal with its `solve` command.

const CASE = '/cases/TC-2026-114'
const EXP = `${CASE}/export`
const CARVED = `${CASE}/carved/recup_dir.1`
const IMG = `${CASE}/images`
const FORGED = 'Sahyadri_INV-2026-0457.pdf'
const FORGED_CARVED = 'f0001184.pdf'
const PHOTO_CARVED = 'f0001312.jpg'
const MODEL = 'Indus Note 9 Pro'
const SHOT = '2026:11:02 18:47:10'
const PRODUCER = 'DocuForge PDF 2.1'
const AUTHOR = 'asha.k'

const chr = (...xs: number[]) => String.fromCharCode(...xs)
const u16 = (n: number) => chr((n >> 8) & 0xff, n & 0xff)
const u32 = (n: number) => chr((n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff)

function crc32(s: string): number {
  let c = ~0
  for (let i = 0; i < s.length; i++) {
    c ^= s.charCodeAt(i)
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

// ---------------------------------------------------------------- PNG (the seal image hiding as readme.txt)
function png(title: string): string {
  const chunk = (type: string, data: string) => u32(data.length) + type + data + u32(crc32(type + data))
  const ihdr = u32(120) + u32(120) + chr(8, 6, 0, 0, 0) // 120x120, 8-bit RGBA
  const idat = chr(0x78, 0x9c, 0xed, 0xc1, 0x01, 0x0d, 0x00, 0x00, 0x00, 0xc2, 0xa0, 0xf7, 0x4f, 0x6d, 0x0e, 0x37, 0xa0, 0x00, 0x00, 0x00, 0x00, 0x00)
  return '\x89PNG\r\n\x1a\n' + chunk('IHDR', ihdr) + chunk('tEXt', 'Title\0' + title) + chunk('IDAT', idat) + chunk('IEND', '')
}

// ---------------------------------------------------------------- JPEG with a real (tiny) EXIF block
function jpeg(make: string, model: string, software: string, when: string): string {
  // TIFF header, big-endian; IFD0 has Make, Model, Software, DateTime and a pointer to the Exif IFD (DateTimeOriginal)
  const strs = [make, model, software, when].map((s) => s + '\0')
  const ifd0Len = 2 + 5 * 12 + 4
  let dataOff = 8 + ifd0Len
  const entries: string[] = []
  const tags = [0x010f, 0x0110, 0x0131, 0x0132]
  strs.forEach((s, i) => { entries.push(u16(tags[i]) + u16(2) + u32(s.length) + u32(dataOff)); dataOff += s.length })
  const exifIfdOff = dataOff
  entries.push(u16(0x8769) + u16(4) + u32(1) + u32(exifIfdOff))
  const dto = when + '\0'
  const exifIfd = u16(1) + u16(0x9003) + u16(2) + u32(dto.length) + u32(exifIfdOff + 18) + u32(0) + dto
  const tiff = 'MM\0\x2a' + u32(8) + u16(5) + entries.join('') + u32(0) + strs.join('') + exifIfd
  const app1 = '\xff\xe1' + u16(2 + 6 + tiff.length) + 'Exif\0\0' + tiff
  const dqt = '\xff\xdb' + u16(67) + '\0' + chr(...Array.from({ length: 64 }, (_, i) => 2 + ((i * 7) % 23)))
  const sof = '\xff\xc0' + u16(17) + chr(8) + u16(1080) + u16(1920) + chr(3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1)
  const scan = '\xff\xda' + u16(12) + chr(3, 1, 0, 2, 0x11, 3, 0x11, 0, 0x3f, 0) + chr(0xf9, 0xfe, 0x8a, 0x28, 0xa2, 0x80, 0x0a, 0x28, 0xa2, 0x80, 0x3f, 0xff, 0xd9)
  return '\xff\xd8' + app1 + dqt + sof + scan
}

// ---------------------------------------------------------------- PDF (small but well-formed enough for file/strings)
function pdf(title: string, author: string, creator: string, producer: string, created: string, body: string): string {
  const info = `<<\n/Title (${title})\n/Author (${author})\n/Creator (${creator})\n/Producer (${producer})\n/CreationDate (${created})\n/ModDate (${created})\n>>`
  const stream = `BT /F1 11 Tf 56 780 Td (${body}) Tj ET`
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 5 0 R /Resources << /Font << /F1 6 0 R >> >> >>',
    info,
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let out = '%PDF-1.7\n%\xe2\xe3\xcf\xd3\n'
  const offs: number[] = []
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n` })
  const xref = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R /Info 4 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return out
}

// ---------------------------------------------------------------- Office files are ZIP containers
function ooxml(kind: 'word' | 'xl', inner: string): string {
  const name = kind === 'word' ? 'word/document.xml' : 'xl/workbook.xml'
  return 'PK\x03\x04' + u16(0x1400) + u16(0) + u16(0) + u16(0x8c5a) + u16(0x6259) + u32(crc32(inner)) + chr(inner.length & 0xff, inner.length >> 8, 0, 0) + chr(inner.length & 0xff, inner.length >> 8, 0, 0) +
    chr(name.length, 0, 0, 0) + name + inner + 'PK\x05\x06' + '\0'.repeat(18)
}

// ---------------------------------------------------------------- the exhibit's image (a tiny stand-in for 8 GB)
function bootSector(dirty: boolean): string {
  const bpb = '\xeb\x58\x90' + 'MSDOS5.0' + chr(0x00, 0x02, 0x08) + chr(0x20, 0x00) + chr(0x02, 0, 0, 0, 0, 0xf8, 0, 0, 0x3f, 0, 0xff, 0, 0, 0x08, 0, 0, 0, 0x60, 0xec, 0x00)
  const ext = chr(0x7e, 0x3b, 0, 0, 0, 0, 0, 0, 0x02, 0, 0, 0, 0x01, 0, 0x06, 0) + '\0'.repeat(12) + chr(0x80, dirty ? 0x01 : 0x00, 0x29, 0x31, 0x9a, 0x6c, 0x2e) + 'FLASHGO    ' + 'FAT32   '
  return bpb + ext + '\0'.repeat(32) + 'This lab image is a tiny stand-in for the 8 GB original.' + '\0'.repeat(16) + '\x55\xaa'
}
const ORIGINAL_IMAGE = bootSector(false)
const hashOf = (s: string) => sha256(bytesOf(s))
const IMAGE_HASH = hashOf(ORIGINAL_IMAGE)

// ---------------------------------------------------------------- evidence files
const GENUINE = (n: string, date: string, amount: string) => pdf(`Tax Invoice INV-2026-${n}`, 'Sahyadri Office Supplies', 'SahyadriBill 3.2', 'SahyadriBill 3.2 PDF engine', date, `SAHYADRI OFFICE SUPPLIES  Tax Invoice INV-2026-${n}  Bill to: Malabar Spice Exports  Total Rs ${amount}`)
const INV_0412 = GENUINE('0412', "D:20261006113020+05'30'", '38,940.00')
const INV_0438 = GENUINE('0438', "D:20261028150212+05'30'", '52,316.00')
const INV_0457 = pdf('Tax Invoice INV-2026-0457', AUTHOR, 'DocuForge Writer', PRODUCER, "D:20261103211402+05'30'", 'SAHYADRI OFFICE SUPPLIES  Tax Invoice INV-2026-0457  Bill to: Malabar Spice Exports  Total Rs 4,86,000.00  Bank: A/c 000111222333 IFSC XXXX0000001')
const MANUAL = pdf('FlashGo User Guide', 'Kingsmrk', 'Kingsmrk DocTools', 'Kingsmrk DocTools 1.0', "D:20250115090000+05'30'", 'FlashGo 8 GB quick start')
const AUTORUN = '[autorun]\r\nicon=FlashGo.ico\r\nlabel=FLASHGO\r\n'
const SEAL = png('Sahyadri Office Supplies - seal scan')
const HOLIDAY = jpeg('Indus Devices', 'Indus Note 7', 'IndusCam 3.0', '2026:05:14 07:22:41')
const PHOTO = jpeg('Indus Devices', MODEL, 'IndusCam 4.1', SHOT)
const RATES = ooxml('xl', '<workbook><sheets><sheet name="Rates 2026"/></sheets></workbook>')
const LETTER = ooxml('word', '<w:document><w:body><w:p>Malabar Spice Exports letterhead</w:p></w:body></w:document>')

const FLS = `# fls -r -p -o 2048 EX03_working_copy_A.dd   (The Sleuth Kit; * = deleted name)
r/r 3:\tFLASHGO     (Volume Label Entry)
r/r 6:\tautorun.inf
r/r 8:\tFlashGo_Manual.pdf
d/d 10:\tAccounts
r/r 4102:\tAccounts/${'Sahyadri_INV-2026-0412.pdf'}
r/r 4104:\tAccounts/${'Sahyadri_INV-2026-0438.pdf'}
r/r * 4106:\tAccounts/${FORGED}
r/r * 4108:\tAccounts/~$voice_draft.docx
r/r 4110:\tAccounts/Rate_Card_2026.xlsx
d/d 12:\tDocs
r/r 4614:\tDocs/Letterhead_Template.docx
d/d 14:\tDrivers
r/r 5126:\tDrivers/readme.txt
d/d 16:\tPhotos
r/r 5638:\tPhotos/Holiday_Munnar_02.jpg
r/r * 5640:\tPhotos/IMG_4471.JPG
r/r * 5642:\tPhotos/Holiday_Munnar_01.jpg
v/v 15727299:\t$MBR
v/v 15727300:\t$FAT1
v/v 15727301:\t$FAT2
V/V 15727302:\t$OrphanFiles
`

const PHOTOREC = `PhotoRec 7.2 (lab notes, Pooja Nair) - carved from unallocated space of EX03_working_copy_A.dd
Output folder: ${CASE}/carved/recup_dir.1/   (PhotoRec names files by start sector; original names are not kept)
  f0000896.pdf   duplicate of an allocated file (same hash as Accounts/Sahyadri_INV-2026-0412.pdf)
  ${FORGED_CARVED}   PDF, 1 page
  ${PHOTO_CARVED}   JPEG photo
Viewer notes: ${PHOTO_CARVED} shows a printed Sahyadri invoice (INV-2026-0438) lying on a desk, photographed at an angle.
Holiday_Munnar_01.jpg (deleted) was overwritten and could not be recovered.
`

const KNOWN = `# Known files (vendor-preloaded content of a new Kingsmrk FlashGo 8 GB), SHA-256. Matching files can be set aside.
${hashOf(AUTORUN)}  autorun.inf
${hashOf(MANUAL)}  FlashGo_Manual.pdf
`

const COPY_A = ORIGINAL_IMAGE
const COPY_B = bootSector(true)

const ACQ_LOG = `VINDHYA REGIONAL CYBER FORENSIC LABORATORY - TRAINING CASE TC-2026-114
Exhibit register and chain of custody (all times IST)

EXHIBIT EX-03  USB flash drive "Kingsmrk FlashGo 8 GB", serial FG8-22C41907, blue casing.
  Seized 2026-11-24 13:10 at the accounts office of Malabar Spice Exports, Kozhikode, by SI Arjun Menon
  (seizure memo SM-88/2026, two witnesses), in sealed envelope E-5531.
  2026-11-26 11:00  Received at the lab from SI Arjun Menon. Seal E-5531 intact, photographed.   Sneha Varghese (custodian)
  2026-11-26 11:05  Stored in evidence room, rack C-4.                                           Sneha Varghese
  2026-12-01 10:20  Issued to examiner for imaging. Seal intact.                                 Pooja Nair (examiner)
  2026-12-01 10:24  Connected through hardware USB write blocker WB-02 (tested 2026-11-30, pass).  Pooja Nair
  2026-12-01 10:26  Raw (dd) image EX03.dd started.                                              Pooja Nair
  2026-12-01 10:51  Acquisition hash   SHA-256 ${IMAGE_HASH}
  2026-12-01 10:58  Verification hash  SHA-256 ${IMAGE_HASH}  (match)
  2026-12-01 11:05  Exhibit resealed in envelope E-5602, returned to rack C-4.                   Pooja Nair
  2026-12-02 09:40  Working copies made from EX03.dd for training:
                      EX03_working_copy_A.dd  (made on the lab analysis server)
                      EX03_working_copy_B.dd  (made by a trainee on a desktop PC; not yet verified)
                    Each copy must be hashed and compared with the acquisition hash before use.
`

const README = `VINDHYA REGIONAL CYBER FORENSIC LABORATORY - examiner workstation (read-only lab)

Training case TC-2026-114: a complaint of a forged supplier invoice (INV-2026-0457, Rs 4,86,000) at Malabar Spice
Exports. The police seized a USB stick (exhibit EX-03) from the accounts office and sent it with a request:
"Examine EX-03 for invoices of Sahyadri Office Supplies and any related files, including deleted ones."

  ${CASE}/custody/acquisition_log.txt     exhibit register, chain of custody, image hash
  ${IMG}/                                  working copies of the image (tiny stand-ins for the 8 GB image)
  ${CASE}/analysis/fls_EX03.txt           file listing of the image, including deleted names (*)
  ${EXP}/                                  allocated files exported from the image
  ${CASE}/carved/                          files carved from unallocated space (PhotoRec), with notes
  ${CASE}/reference/known_files.sha256     hashes of known, uninteresting files

Useful here: sha256sum, file, xxd, strings, grep -r, find.
Type help to see the commands. Tickets are in the panel on the left.
Everything here is a training lab: the lab, companies, people, devices and documents are invented.
`

const SOP = `LAB SOP 4.2 - EXAMINING STORAGE MEDIA (short version)
1. Never examine the original exhibit. Image it through a tested write blocker; hash the image twice (acquisition and verification).
2. Work only on a copy whose hash matches the acquisition hash. Re-hash at the end of the examination.
3. Note every step, tool and version in the case notes: another examiner must be able to repeat it and get the same result.
4. Trust content, not names: check file signatures (magic bytes), not extensions.
5. Report what the evidence shows, with the exhibit, path and hash of every file you rely on. Opinions on guilt are for the court.
`

export const DFIR_DISK_CARVING: Project = {
  id: 'dfir-disk-carving',
  field: 'cyber',
  category: 'forensics',
  reportName: 'Forensic examination report',
  date: 'Thu Dec 10 15:12:48 IST 2026',
  where: {
    who: 'Forensic examiners in state and central forensic science laboratories (cyber or computer-forensics divisions), police cyber cells, and private forensic labs that work for courts, companies and law firms.',
    when: 'When police or a court send a seized exhibit (phone, USB stick, laptop) with written questions, typically in fraud, cheating, harassment or data-theft cases, and the answer will be read out in court.',
    why: [
      'Deleted files and hidden metadata are often the evidence that settles a fraud case: who made a document, with which software, and when.',
      'Courts accept digital evidence only if its integrity can be shown. In India, Section 63 of the Bharatiya Sakshya Adhiniyam, 2023 requires a certificate for electronic records that includes their hash value; ISO/IEC 27037 sets out how evidence should be acquired and preserved.',
      'A single careless step (working on the original, a copy made without a write blocker, an unlogged transfer) can get the evidence thrown out and let a guilty person go, or worse, wrongly implicate an innocent one.',
      'Examiners testify. Every finding must be repeatable by another examiner from the notes, which is why labs work to written procedures.',
    ],
  },
  role: 'Digital Forensics Examiner',
  title: 'The forged invoice on the USB stick',
  company: 'Vindhya Regional Cyber Forensic Laboratory',
  summary: 'A seized USB stick in an invoice-fraud case. Verify the image hash, recover the deleted invoice\'s name, catch a file whose extension lies, read the real author and software from PDF metadata, and date a carved photo from its EXIF data.',
  minutes: 60,
  premium: true,
  host: 'cfl-ws-07',
  user: 'examiner',
  brief: [
    'You are a digital forensics examiner at the Vindhya Regional Cyber Forensic Laboratory, an invented state lab. This is a training case built like a real one. Malabar Spice Exports (invented) paid Rs 4,86,000 against invoice INV-2026-0457 from its stationery supplier, Sahyadri Office Supplies. Sahyadri says it never issued that invoice. Police seized a USB stick from the accounts office.',
    'The stick was imaged through a write blocker and the image hashed. Your job is to answer the police request: what is on the stick about Sahyadri invoices, including deleted files, and what the files themselves say about how and when they were made.',
    'You report what the evidence shows: file names, paths, hashes, metadata. Who did what, and why, is for the investigation and the court.',
  ],
  team: [
    { name: 'Pooja Nair', role: 'Senior examiner (imaging and carving)' },
    { name: 'Sneha Varghese', role: 'Evidence custodian' },
    { name: 'SI Arjun Menon', role: 'Investigating officer (police)' },
  ],
  files: {
    '/home/examiner/README.txt': README,
    '/home/examiner/sop/examining-storage-media.txt': SOP,
    [`${CASE}/custody/acquisition_log.txt`]: ACQ_LOG,
    [`${IMG}/EX03_working_copy_A.dd`]: COPY_A,
    [`${IMG}/EX03_working_copy_B.dd`]: COPY_B,
    [`${CASE}/analysis/fls_EX03.txt`]: FLS,
    [`${CASE}/reference/known_files.sha256`]: KNOWN,
    [`${EXP}/autorun.inf`]: AUTORUN,
    [`${EXP}/FlashGo_Manual.pdf`]: MANUAL,
    [`${EXP}/Accounts/Sahyadri_INV-2026-0412.pdf`]: INV_0412,
    [`${EXP}/Accounts/Sahyadri_INV-2026-0438.pdf`]: INV_0438,
    [`${EXP}/Accounts/Rate_Card_2026.xlsx`]: RATES,
    [`${EXP}/Docs/Letterhead_Template.docx`]: LETTER,
    [`${EXP}/Drivers/readme.txt`]: SEAL,
    [`${EXP}/Photos/Holiday_Munnar_02.jpg`]: HOLIDAY,
    [`${CASE}/carved/photorec_notes.txt`]: PHOTOREC,
    [`${CARVED}/f0000896.pdf`]: INV_0412,
    [`${CARVED}/${FORGED_CARVED}`]: INV_0457,
    [`${CARVED}/${PHOTO_CARVED}`]: PHOTO,
  },
  tickets: [
    {
      id: 'FX-401', level: 'Easy', from: 'Pooja Nair (senior examiner)', title: 'Which copy can you trust?',
      body: [`There are two working copies of the image in ${IMG}/. One was made by a trainee on an ordinary desktop. Hash both and compare with the acquisition hash in ${CASE}/custody/acquisition_log.txt.`, 'Which working copy may you examine? Give its file name.'],
      answer: { kind: 'text', placeholder: 'file name', accept: ['EX03_working_copy_A.dd', `${IMG}/EX03_working_copy_A.dd`, 'copy_a', 'a'],
        near: [{ answer: 'EX03_working_copy_B.dd', says: 'Compare all of its hash with the log: it differs. That copy was changed after imaging, so it cannot be used.' }, { answer: 'EX03.dd', says: 'That is the master image, kept untouched. Examiners work on a verified working copy.' }] },
      hints: [`grep "SHA-256" ${CASE}/custody/acquisition_log.txt shows the acquisition hash.`, `sha256sum takes several files: sha256sum ${IMG}/EX03_working_copy_A.dd ${IMG}/EX03_working_copy_B.dd`],
      solve: `sha256sum ${IMG}/EX03_working_copy_A.dd ${IMG}/EX03_working_copy_B.dd | grep ${IMAGE_HASH.slice(0, 16)}`,
      review: 'Correct. Copy B differs because the trainee plugged it into a desktop with no write protection and Windows mounted the volume and wrote to it: one byte in the boot sector changed (xxd both copies and compare the lines to find it). One byte is enough to break the hash, and it is enough for a defence lawyer to ask what else changed. Copy B is deleted from use and the incident goes in the case notes.',
      report: 'Integrity: working copy {answer} matched the acquisition hash and was used for the examination; working copy B did not match and was excluded.',
    },
    {
      id: 'FX-402', level: 'Easy', from: 'SI Arjun Menon (investigating officer)', title: 'What was deleted?',
      body: [`The file listing of the stick is in ${CASE}/analysis/fls_EX03.txt. Deleted names are marked with *.`, 'What was the name of the deleted PDF invoice?'],
      answer: { kind: 'text', placeholder: 'file name', accept: [FORGED, `Accounts/${FORGED}`],
        near: [{ answer: 'Sahyadri_INV-2026-0438.pdf', says: 'That one is still allocated (no *). Look for the deleted PDF.' }, { answer: '~$voice_draft.docx', says: 'Deleted, yes, but that is a Word owner (lock) file, not a PDF invoice.' }] },
      hints: ['Deleted entries look like "r/r * 4106:". grep for the asterisk (escape it: "\\*").', `grep "\\*" ${CASE}/analysis/fls_EX03.txt`],
      solve: `grep "\\*" ${CASE}/analysis/fls_EX03.txt`,
      review: 'Right: the disputed invoice itself, deleted from the Accounts folder. On FAT, deleting a file marks its directory entry as free (the first byte of the short name is replaced) and frees its clusters, but the data stays until something overwrites it. That is why the next step is carving. Also notice ~$voice_draft.docx: Word creates "~$" owner files while a document is open, so someone had a document named like "invoice_draft.docx" open from this stick.',
      report: 'The file system listing shows a deleted file Accounts/{answer} (the disputed invoice number), alongside a deleted Word owner file ~$voice_draft.docx.',
    },
    {
      id: 'FX-403', level: 'Medium', from: 'Pooja Nair (senior examiner)', title: 'A file that lies',
      body: [`Check the exported files in ${EXP}/ by their content, not their names. Set aside the known vendor files (${CASE}/reference/known_files.sha256).`, 'One file\'s extension does not match what it really is. Which file?'],
      answer: { kind: 'text', placeholder: 'file name', accept: ['readme.txt', 'Drivers/readme.txt', `${EXP}/Drivers/readme.txt`],
        near: [{ answer: 'Rate_Card_2026.xlsx', says: 'file says "Microsoft Excel 2007+", which is right: .xlsx files are ZIP containers. Keep looking.' }, { answer: 'Letterhead_Template.docx', says: 'A .docx is a ZIP container with a word/ folder inside, so "Microsoft Word 2007+" is correct.' }, { answer: 'autorun.inf', says: 'That is a known vendor file (its hash is in the known-files list) and it really is text.' }] },
      hints: [`List the files: find ${EXP} -name "*"`, `file accepts several paths: file ${EXP}/Drivers/readme.txt ${EXP}/Accounts/Rate_Card_2026.xlsx ...  A .txt should say "ASCII text".`,
        `Or look at the first bytes: xxd -l 16 ${EXP}/Drivers/readme.txt`],
      solve: `grep -rl "IHDR" ${EXP}`,
      review: 'A PNG image named readme.txt in a Drivers folder. Its first eight bytes, 89 50 4E 47 0D 0A 1A 0A, are the PNG signature whatever the name says, and its text chunk is titled "Sahyadri Office Supplies - seal scan". Renaming a file is the simplest way to hide it from someone who only looks at names. Forensic tools flag "signature mismatch" automatically; now you know what they check.',
      report: 'Signature mismatch: {answer} is a PNG image (magic bytes 89 50 4E 47), titled "Sahyadri Office Supplies - seal scan", stored under a text-file name.',
    },
    {
      id: 'FX-404', level: 'Medium', from: 'SI Arjun Menon (investigating officer)', title: 'Who made the invoice? (software)',
      body: [`PhotoRec carved the deleted PDF back from unallocated space; carved files lose their names (${CASE}/carved/). Find the carved copy of INV-2026-0457 and read its metadata.`, 'Genuine Sahyadri invoices on the stick were produced by their billing software. What does the carved invoice give as its Producer?'],
      answer: { kind: 'text', placeholder: 'producer', accept: [PRODUCER, 'DocuForge PDF', 'DocuForge'],
        near: [{ answer: 'SahyadriBill 3.2 PDF engine', says: 'That is the producer of the genuine invoices (0412, 0438). Look at the carved copy of 0457.' }, { answer: 'DocuForge Writer', says: 'That is the Creator (the application the document was written in). The ticket asks for the Producer.' }] },
      hints: [`Which carved file is it? grep -rl "INV-2026-0457" ${CASE}/carved`, `A PDF keeps its metadata in an Info dictionary: strings ${CARVED}/${FORGED_CARVED} | grep -i producer`],
      solve: `strings ${CARVED}/${FORGED_CARVED} | grep -i producer`,
      review: 'The two genuine invoices say SahyadriBill 3.2; the disputed one was produced by a general office suite (DocuForge) and created on 3 November at 21:14 IST, outside office hours. That does not prove forgery on its own, but it is a strong, checkable difference: Sahyadri can confirm what software they use, and the investigating officer can look for DocuForge on the office computers.',
      report: 'The carved INV-2026-0457 ({answer}, created 2026-11-03 21:14 IST) differs from genuine Sahyadri invoices on the same stick (SahyadriBill 3.2 PDF engine).',
    },
    {
      id: 'FX-405', level: 'Medium', from: 'SI Arjun Menon (investigating officer)', title: 'Who made the invoice? (author field)',
      body: ['The same metadata has an Author field. What does it say on the carved INV-2026-0457?'],
      answer: { kind: 'text', placeholder: 'author', accept: [AUTHOR],
        near: [{ answer: 'Sahyadri Office Supplies', says: 'That is the author on the genuine invoices. Read the carved 0457 copy.' }, { answer: 'Kingsmrk', says: 'That is the stick maker\'s manual. Read the carved 0457 copy.' }] },
      hints: ['Same file, same method: the Info dictionary.', `strings ${CARVED}/${FORGED_CARVED} | grep -i author`],
      solve: `strings ${CARVED}/${FORGED_CARVED} | grep -i author`,
      review: 'The Author is "asha.k". Office software fills it from the user name configured on the computer that made the file. Be careful in your report: it shows the setting of the software, not who typed. It can be edited by anyone. Report it exactly ("the Author field of the carved file reads asha.k"), and leave it to the investigation to compare it with user accounts on the office computers.',
      report: 'The Author field of the carved INV-2026-0457 reads "{answer}" (a software setting; it does not by itself identify a person).',
    },
    {
      id: 'FX-406', level: 'Hard', from: 'Pooja Nair (senior examiner)', title: 'The carved photo: which camera?',
      body: [`A deleted photo was carved too: ${PHOTO_CARVED}. My viewer notes say it shows a genuine Sahyadri invoice on a desk. JPEGs from phones carry EXIF metadata: make, model, software, date.`, 'Which camera model took it?'],
      answer: { kind: 'text', placeholder: 'model', accept: [MODEL],
        near: [{ answer: 'Indus Devices', says: 'That is the Make (manufacturer). The next text value in the EXIF block is the Model.' }, { answer: 'Indus Note 7', says: 'That is the holiday photo that is still on the stick. Read the carved photo.' }, { answer: 'IndusCam 4.1', says: 'That is the Software tag (the camera app). Which value is the Model?' }] },
      hints: [`Check it is a JPEG with EXIF: file ${CARVED}/${PHOTO_CARVED}`, `EXIF text values are readable with strings: strings ${CARVED}/${PHOTO_CARVED}. They are stored in order Make, Model, Software, DateTime.`],
      solve: `strings ${CARVED}/${PHOTO_CARVED}`,
      review: 'An Indus Note 9 Pro. A phone model is a lead the investigation can follow: the officer can check which staff use that model, and a seized phone\'s photo gallery or cloud backup may hold the same picture. You read raw EXIF with strings; in practice an examiner uses ExifTool, which also names each tag. Knowing the layout helps when a file is damaged and tools give up.',
      report: `The carved photo ${PHOTO_CARVED} has EXIF Make "Indus Devices" and Model "{answer}".`,
    },
    {
      id: 'FX-407', level: 'Hard', from: 'SI Arjun Menon (investigating officer)', title: 'When was the photo taken?',
      body: ['When was the carved photo taken, according to its EXIF DateTimeOriginal tag? Give it exactly as stored (YYYY:MM:DD HH:MM:SS).'],
      answer: { kind: 'text', placeholder: 'YYYY:MM:DD HH:MM:SS', accept: [SHOT, '2026-11-02 18:47:10', '02/11/2026 18:47:10', '2026/11/02 18:47:10'],
        near: [{ answer: '2026:05:14 07:22:41', says: 'That is the holiday photo. Read the carved file.' }, { answer: "D:20261103211402+05'30'", says: 'That is the PDF\'s creation time. The ticket asks about the photo.' }] },
      hints: ['EXIF dates look like 2026:01:31 23:59:59 (colons in the date too).', `strings ${CARVED}/${PHOTO_CARVED} | grep -E "^[0-9]{4}:[0-9]{2}:[0-9]{2}"`],
      solve: `strings ${CARVED}/${PHOTO_CARVED} | grep -E "^[0-9]{4}:[0-9]{2}:[0-9]{2}"`,
      review: 'Monday 2 November, 18:47:10: the evening before the disputed invoice was created (3 November, 21:14). Two cautions for the report: EXIF times come from the phone\'s clock and usually carry no time zone, and they can be edited. So write "the EXIF DateTimeOriginal reads ..." and corroborate it with other sources (cloud backup timestamps, the phone itself) before anyone builds a timeline on it.',
      report: 'The carved photo\'s EXIF DateTimeOriginal reads {answer} (camera clock, no time zone recorded), the day before the disputed invoice\'s PDF creation date.',
    },
    {
      id: 'FX-408', level: 'Hard', from: 'Pooja Nair (senior examiner)', title: 'The defence will ask',
      body: ['The officer wants a quick look: "Just plug the original stick into your PC and open the folder, it is faster." What do you do?'],
      answer: { kind: 'choice', options: [
        { text: 'Plug it in quickly to look, but do not open or save any file.', why: 'Simply mounting a drive lets the operating system write to it (as copy B showed). The original exhibit changes, and its hash no longer matches the one in the custody log.' },
        { text: 'Decline politely: the original stays sealed. Show the findings from the verified working copy, keep every step in the case notes, re-hash the copy at the end, and update the custody log for any handling of the exhibit.', right: true, why: 'Original untouched, analysis on a verified copy made through a write blocker, every step documented and repeatable. That is what lets the findings stand up in court.' },
        { text: 'Open the original only through the trainee\'s desktop, since copy B was made there anyway.', why: 'That desktop already changed a copy. Using it on the original repeats the mistake on the one item that must never change.' },
        { text: 'Skip the paperwork for this one, since the officer is present and can vouch for it.', why: 'A gap in the custody record is exactly what the defence will attack. Every handling must be written down, whoever is present.' },
      ] },
      hints: ['What happened to copy B?', 'Original sealed, verified copy, documented steps.'],
      review: 'Right. ISO/IEC 27037 and RFC 3227 say the same thing in different words: minimise changes to the original, document everything, and be able to show integrity with hashes. Your report lists each finding with exhibit, path and SHA-256, so any other examiner, including one hired by the defence, can repeat it and get the same answer.',
      report: 'Method: the original exhibit EX-03 was not examined directly; all work was done on a verified working copy (SHA-256 matching acquisition), with each step recorded in the case notes and the custody log kept complete.',
    },
  ],
  skills: [
    { label: 'Glossary: file carving', href: '#term-file-carving' },
    { label: 'Glossary: chain of custody', href: '#term-chain-of-custody' },
    { label: 'Glossary: hashing', href: '#term-hashing' },
    { label: 'Glossary: digital forensics', href: '#term-digital-forensics' },
  ],
  debrief: [
    'Integrity is the foundation: verify the copy, never touch the original, and write everything down. Without that, no finding below it counts.',
    'Content beats names: magic bytes revealed a renamed image, and carving brought back a deleted file whose name was gone.',
    'Metadata (PDF Producer and Author, EXIF model and time) gives strong leads, but it is editable and records settings, not people. Report it exactly and let the investigation corroborate it.',
  ],
  refs: [
    { label: 'NIST SP 800-86: Guide to Integrating Forensic Techniques into Incident Response', url: 'https://csrc.nist.gov/pubs/sp/800/86/final' },
    { label: 'ISO/IEC 27037:2012: Guidelines for identification, collection, acquisition and preservation of digital evidence', url: 'https://www.iso.org/standard/44381.html' },
    { label: 'RFC 3227: Guidelines for Evidence Collection and Archiving', url: 'https://www.rfc-editor.org/rfc/rfc3227' },
    { label: 'The Sleuth Kit: fls', url: 'https://wiki.sleuthkit.org/fls/' },
  ],
}
