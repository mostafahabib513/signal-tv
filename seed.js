'use strict';
const crypto = require('crypto');
const { db, hashPassword, nowISO, setSetting } = require('./db');

const DAY = 86400000;
const iso = (offsetDays) => new Date(Date.now() + offsetDays * DAY).toISOString();

const STREAMS = [
  'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
  'https://test-streams.mux.dev/tos_ismc/main.m3u8',
  'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
  'https://cph-p2p-msl.akamaized.net/hls/live/2000341/test/master.m3u8',
  'https://test-streams.mux.dev/pts_shift/master.m3u8',
  'https://storage.googleapis.com/shaka-demo-assets/angel-one-hls/hls.m3u8',
];
const stream = (i) => STREAMS[i % STREAMS.length];

function seed() {
  const insPkg = db.prepare('INSERT INTO packages(name,price,note,sort) VALUES(?,?,?,?)');
  insPkg.run('الباقة الأساسية', '١٥٠ ج/شهر', 'قنوات مباشرة + مكتبة محدودة', 1);
  insPkg.run('الباقة الكاملة', '٢٥٠ ج/شهر', 'كل القنوات + كل المكتبة + التسجيلات', 2);

  const channels = [
    ["الأخبار 24", "أخبار"],
    ["الاقتصاد", "أخبار"],
    ["الرياضة 1", "رياضة"],
    ["الرياضة 2", "رياضة"],
    ["سينما برو", "أفلام"],
    ["سينما كلاسيك", "أفلام"],
    ["دراما بلس", "دراما"],
    ["مسلسلات", "دراما"],
    ["أطفال بلس", "أطفال"],
    ["كرتون", "أطفال"],
    ["وثائقي", "وثائقي"],
    ["الطبيعة", "وثائقي"],
    ["موسيقى", "موسيقى"],
    ["منوعات", "منوعات"],
    ["مطبخ", "لايف ستايل"],
    ["سفر", "لايف ستايل"],
    ["أخبار العالم", "أخبار"],
    ["أخبار المحافظات", "أخبار"],
    ["البرلمان", "أخبار"],
    ["الطقس", "أخبار"],
    ["الرياضة 3", "رياضة"],
    ["ملاعب", "رياضة"],
    ["سباقات", "رياضة"],
    ["كرة السلة", "رياضة"],
    ["أفلام أكشن", "أفلام"],
    ["أفلام عالمية", "أفلام"],
    ["سهرة سينما", "أفلام"],
    ["سينما مصرية", "أفلام"],
    ["دراما تركية", "دراما"],
    ["دراما مصرية", "دراما"],
    ["مسرح", "دراما"],
    ["حلقات قديمة", "دراما"],
    ["أطفال تعلّم", "أطفال"],
    ["حكايات", "أطفال"],
    ["أغاني أطفال", "أطفال"],
    ["عالم الحيوان", "أطفال"],
    ["التاريخ", "وثائقي"],
    ["علوم", "وثائقي"],
    ["فضاء", "وثائقي"],
    ["أعماق البحار", "وثائقي"],
    ["طرب", "موسيقى"],
    ["كلاسيك", "موسيقى"],
    ["راديو FM", "موسيقى"],
    ["موسيقى عالمية", "موسيقى"],
    ["برامج", "منوعات"],
    ["ترفيه", "منوعات"],
    ["ستاند أب", "منوعات"],
    ["صحة", "لايف ستايل"],
    ["ديكور", "لايف ستايل"],
    ["سيارات", "لايف ستايل"]
  ];
  const insCh = db.prepare('INSERT INTO channels(name,number,category,stream_url,package_ids,active,sort,created_at) VALUES(?,?,?,?,?,1,?,?)');
  channels.forEach((c, i) => {
    insCh.run(c[0], i + 1, c[1], stream(i), '[1,2]', i + 1, nowISO());
  });

  const movies = [
    ['ظل المدينة', 'دراما · جريمة', '2025', '128', '8.1', 'محقّق يعود إلى مدينته بعد عشر سنوات ليجد قضية قديمة لم تُغلق. كل خيط يقوده إلى شخص كان يثق به.', ['#3B2E7E', '#0B0D12']],
    ['الرحلة الأخيرة', 'أكشن · مغامرة', '2024', '116', '7.6', 'سائق شاحنة يقبل توصيلة أخيرة قبل أن يعتزل، فيجد نفسه في قلب مطاردة عبر الصحراء.', ['#7A3B12', '#0B0D12']],
    ['بحر من رمل', 'دراما', '2025', '134', '8.4', 'عائلة تعود إلى بيت الجد في الصحراء، وتكتشف أن ما تركوه هناك لم ينتظرهم بهدوء.', ['#6B4A1E', '#0B0D12']],
    ['ليلة في القاهرة', 'كوميديا · رومانسي', '2025', '104', '7.9', 'ليلتان في مدينة لا تنام، واثنان يقرران أن يكذبا على بعضهما من أول دقيقة.', ['#5E2350', '#0B0D12']],
    ['المفتاح', 'غموض · إثارة', '2024', '112', '8.0', 'مفتاح واحد في جيب معطف قديم، وباب في شقة لم يفتحه أحد منذ ثلاثين عامًا.', ['#26456B', '#0B0D12']],
    ['ضوء بعيد', 'خيال علمي', '2025', '141', '8.6', 'إشارة من محطة فضائية صامتة منذ خمس سنوات، وفريق يُرسل ليعرف من أرسلها.', ['#1F6B7A', '#0B0D12']],
  ];
  const insLib = db.prepare(`INSERT INTO library(type,title,description,year,genre,rating,duration,stream_url,poster,backdrop,package_ids,kind,sort,created_at)
    VALUES('movie',?,?,?,?,?,?,?,?,?,'[1,2]','vod',?,?)`);
  movies.forEach((m, i) => {
    insLib.run(m[0], m[5], m[2], m[1], m[4], m[3] + ' د', stream(i + 1), 'art:' + (i + 1), 'art:' + (i + 1), i + 1, nowISO());
  });

  const series = [
    ['الحارة', 'دراما اجتماعية', '2025', '8.7', 'ثلاث عائلات في حارة واحدة، وميراث صغير يقلب حياة الجميع.', 8],
    ['خط النهاية', 'أكشن', '2024', '8.2', 'فريق سباق مشترك بين شقيقين لا يتحدثان، وموسم واحد لإنقاذ ما تبقى.', 6],
    ['بيت قديم', 'غموض', '2025', '8.5', 'بيت اشتُري بمزاد، وأوراق في القبو تحكي قصة من عاش فيه قبله.', 10],
  ];
  const insSer = db.prepare(`INSERT INTO library(type,title,description,year,genre,rating,duration,stream_url,poster,backdrop,episodes,package_ids,kind,sort,created_at)
    VALUES('series',?,?,?,?,?,?,?,?,?,?,'[1,2]','vod',?,?)`);
  series.forEach((s, i) => {
    const eps = [];
    for (let e = 1; e <= s[5]; e++) {
      eps.push({ title: 'الحلقة ' + e, duration: (38 + (e % 7)) + ' د', url: stream(i + e) });
    }
    insSer.run(s[0], s[4], s[2], s[1], s[3], s[5] + ' حلقات', stream(i + 2), 'art:' + (i + 10), 'art:' + (i + 10), JSON.stringify(eps), 20 + i, nowISO());
  });

  const recs = [
    ['ملخص الأخبار — المسائية', 'الأخبار 24', 3.5, 1],
    ['المباراة: الشوط الثاني', 'الرياضة 1', 6, 2],
    ['وثائقي: أعماق البحر الأحمر', 'الطبيعة', 11, 3],
    ['سهرة السينما — فيلم الليلة', 'سينما برو', 19, 4],
  ];
  const insRec = db.prepare(`INSERT INTO library(type,title,description,channel_name,recorded_at,expires_at,stream_url,poster,backdrop,package_ids,kind,sort,created_at)
    VALUES('movie',?,?,?,?,?,?,?,?,'[1,2]','recording',?,?)`);
  recs.forEach((r, i) => {
    insRec.run(r[0], 'تسجيل تلقائي من ' + r[1] + ' — يُحفظ على سيرفر المشغّل.', r[1], iso(-0.2), iso(r[2] / 24), stream(i + 3), 'art:' + (i + 20), 'art:' + (i + 20), i + 1, nowISO());
  });

  const insUser = db.prepare('INSERT INTO users(username,pass_hash,name,role,package_id,expires_at,status,created_at,note) VALUES(?,?,?,?,?,?,?,?,?)');
  const adminPw = process.env.ADMIN_PASSWORD || crypto.randomBytes(18).toString('base64url');
  insUser.run('admin', hashPassword(adminPw), 'إدارة الشبكة', 'admin', 2, null, 'active', nowISO(), 'حساب الإدارة');
  insUser.run('0100000001', hashPassword('Demo@1234'), 'مشترك تجريبي — ساري', 'user', 2, iso(30), 'active', nowISO(), 'اشتراك ساري ٣٠ يوم');
  insUser.run('0100000002', hashPassword('Demo@1234'), 'مشترك تجريبي — منتهي', 'user', 1, iso(-6), 'active', nowISO(), 'اشتراك منتهي');

  setSetting('operator_name', 'SIGNAL');
  setSetting('operator_tagline', 'شبكة البث');
  setSetting('support_phone', '');
  setSetting('support_whatsapp', '');
  setSetting('source_type', '');
  setSetting('source_url', '');
  setSetting('source_username', '');
  setSetting('source_password_enc', '');
  setSetting('source_last_sync', '');
  setSetting('rev', '1');
}

module.exports = { seed };
