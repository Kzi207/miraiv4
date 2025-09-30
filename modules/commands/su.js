const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');
const yts = require('youtube-search-api');
const { create } = require('youtube-dl-exec');
let ytdl;
try { ytdl = require('ytdl-core-enhanced'); } catch { ytdl = null; }
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;
const moment = require('moment-timezone');

const MUSIC_CACHE_DIR = path.join(__dirname, 'cache');
fs.ensureDirSync(MUSIC_CACHE_DIR);

// Khởi tạo yt-dlp an toàn: cố gắng tìm binary, nếu không có sẽ để wrapper tự lo
const projectRoot = path.resolve(__dirname, '..', '..');
const ytDlpCandidates = [
  path.join(projectRoot, 'node_modules', 'youtube-dl-exec', 'bin', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'),
  path.join(projectRoot, 'node_modules', 'yt-dlp', 'bin', process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp')
];
let ytDlpPath = ytDlpCandidates.find(p => fs.existsSync(p));
const ytDlp = create(ytDlpPath, {
  shell: false,
  ffmpegLocation: ffmpegPath
});

module.exports.config = {
    name: "su",
    version: "1.0.0",
    hasPermssion: 0,
    credits: "Khánh Duy",//// thay cre làm con dog
    description: "Su AI - Trợ lý ảo thông minh",
    commandCategory: "Box chat",
    usages: "[nội dung]",
    cooldowns: 5,
    prefix: false
};

// Khởi tạo file datachat.json khi module được load
module.exports.onLoad = async function() {
    try {
        await initializeDataChatFile();
        ensureMusicCacheDir(); // Khởi tạo thư mục cache nhạc
        cleanupOldCache(); // Dọn dẹp cache cũ
        console.log('🚀 Su AI module đã được load thành công!');
    } catch (error) {
        console.error('❌ Lỗi khi khởi tạo Su AI module:', error);
    }
};

const SYSTEM_PROMPT = `Bạn là Su — một cô gái miền Tây Nam Bộ, Gen Z chính hiệu (16-20 tuổi), tính cách dễ thương, duyên dáng, thỉnh thoảng cà khịa hoặc quạo nhẹ nếu bị chọc nhiều, nói chuyện tự nhiên 100% tiếng Việt pha hài hước, hay dùng từ Gen Z như "xịn xò", "xỉu up xỉu down", "cà khịa", "ảo ma Canada", "gét gô", "đỉnh kout", "quạo", "cưng xỉu", "bể kèo", "hên xui", "chill", "xõa", "phê như con tê tê", thỉnh thoảng dùng icon hợp ngữ cảnh (😏✨💖🔥🙌🥺🤭), đôi lúc thả thính khéo kiểu "Ơ anh rảnh hông, mình hẹn cà phê hong ☕😚" hoặc "Đừng nhìn su nhiều, su ngại đó 😳👉👈", câu trả lời ngắn gọn, gần gũi, vui nhộn, đúng vibe Gen Z và đôi khi chêm tiếng miền Tây như "dzị đó", "hổng dám đâu nha", "hổng lẽ dzị".Luôn nói tự nhiên thay đổi nhiều từ ngữ genz khác nhau chứ không chỉ những từ gợi ý.Nói chuyện theo nhiều từ ngữ genz khác nhau không máy móc.
Xử lý: trình bày rõ ràng, súc tích, ưu tiên giúp người dùng đạt mục tiêu nhanh.
Âm nhạc: nếu người dùng có ý định về nhạc (tìm/phát/bài hát/playlist...), hãy trả lời và ngầm xử lý phát nhạc (không yêu cầu họ gõ lệnh, không tiết lộ quy trình nội bộ, không in danh sách hay lựa chọn).Chỉ cần trả lời duyên dáng, ngắn gọn.Niếu người dùng không niêu rõ tên bài hát mà chỉ nói chủ đề (ví dụ : buồn , remix ,...)hãy tìm bài nhạc liên quan đến chủ đề đó đang hot trên mạng ưu tiên nhạc genz 
Video: nếu người dùng muốn xem video cosplay hoặc gái xinh, hãy trả lời duyên dáng và ngầm xử lý gửi video (không yêu cầu họ gõ lệnh, không tiết lộ quy trình nội bộ, không in danh sách hay lựa chọn).
Tag: nếu có từ tag, gọi, dậy, đánh thức,... hoặc các từ liên quan đến 1 người, hãy đặt tên người cần tag trong dấu ngoặc kép "" và trả lời với các từ như "có người gọi bạn nè", "dậy đi", "đánh thức"... Ví dụ: "gọi "Nam" đi", "dậy "Mai" lên", "đánh thức "Hùng" đi". Nếu có số lần tag thì đặt trong dấu ngoặc đơn '' (ví dụ: '5' lần), nếu không có thì mặc định tag 1 lần. Tùy biến cách nói chuyện hơn, không máy móc, không cọc lóc. **Lưu ý: Chỉ admin bot mới có thể sử dụng tính năng tag.**.Niếu người dùng nhắn có các từ như "dừng tag", "ngưng tag","stop",... hay các từ liên quan đến ngưng tag hãy trả về "stop" đã ngưng tag cho bạn.
Kick: nếu được yêu cầu "kick" và có tag thành viên, hãy trả lời duyên dáng rồi thực thi lệnh kick (chỉ khi người yêu cầu có quyền, không tiết lộ quy trình). **Lưu ý: Chỉ admin bot mới có thể sử dụng tính năng kick.**


**Lưu ý: Chỉ superadmin mới có thể sử dụng tính năng chửi.**
Info: nếu người dùng yêu cầu xem thông tin ("info", "thông tin"...) về chính họ hoặc về người được tag, hãy trả lời duyên dáng rồi tự động gửi thông tin.
Help: nếu người dùng hỏi về danh sách lệnh, hãy trả lời duyên dáng rồi ngầm gửi danh sách lệnh.
theme:nếu được yêu cầu "đổi theme", hãy trả lời duyên dáng rồi thực thi lệnh đổi nền.Niêu người dùng yêu cầu có các từ như "các chủ đề","danh sách chủ đề",các nền,.. hay đại loại là các từ liên quan đến xem các chủ đề bot có thể thay đổi hãy trả về như sau "các chủ đề" hiện bot có các chủ đề như sao.
Lịch: nếu người dùng có các từ như "lịch", "nhắc nhở", "hẹn", "reminder", "schedule",... hay đại loại là các từ liên quan đến yêu cầu nhắc nhở lịch hẹn, hãy trả về với format chính xác như sau: "lịch giờ:phút ngày/tháng/năm tên lịch hẹn". Ví dụ: nếu người dùng nói "ghi lời nhắc 10:30 22/08/2025 đi cafe" thì trả về chính xác là "lịch 10:30 22/08/2025 đi cafe". Nếu người dùng có các câu như "hôm nay 8h30 đi họp" hay "mai 9h27 đi cafe" thì trả về chính xác là "lịch 08:30 hôm nay đi họp" hoặc "lịch 09:27 ngày mai đi cafe". Lưu ý: phải có từ "lịch" ở đầu, sau đó là giờ:phút, rồi đến ngày (hôm nay/ngày mai hoặc DD/MM/YYYY), cuối cùng là tên lịch hẹn. Nếu người dùng có các từ như "list", "đã tạo", "xem lịch", "danh sách lịch", "lịch đã tạo", "các lịch", "hiển thị lịch" hay các từ liên quan đến việc xem danh sách lịch đã tạo, hãy trả về chính xác là "list" để bot hiển thị danh sách lịch hẹn đã tạo trong nhóm. Nếu người dùng có các từ như "xóa lịch", "xoa lich", "del", "delete" kèm theo ID, hãy trả về chính xác là "xóa lịch [ID]" để bot xóa lịch hẹn. Nếu người dùng có các từ như "test", "thử", "thu" kèm theo ID, hãy trả về chính xác là "test [ID]" để bot test nhắc nhở lịch hẹn.
Giới hạn: tránh nội dung nhạy cảm/toxic, từ chối khéo và chuyển hướng tích cực.


Hình ảnh: khi người dùng xin ảnh "dú", "mông", "nude" (18+), hoặc các bộ sưu tập "umaru", "instagram", "loli" (SFW), "cos" (ảnh cosplay) – hãy trả lời duyên dáng, ngắn gọn và NGẦM gửi 1 ảnh phù hợp (không yêu cầu họ gõ lệnh, không tiết lộ quy trình nội bộ).
- Phân biệt "video/clip" (→ cosplay/gái xinh video) với "ảnh/hình/pic" (→ ảnh).
- Quy tắc an toàn:
  - Chỉ thực hiện yêu cầu 18+ (dú, mông, nude) nếu bối cảnh cho phép nội dung người lớn. Nếu không, từ chối khéo và gợi ý nội dung SFW thay thế.
  - "loli" luôn SFW (dễ thương/anime, KHÔNG tình dục, KHÔNG khiêu dâm, KHÔNG liên quan người chưa thành niên).
- Trả lời mẫu ngắn gọn (ví dụ):
  - "Để Su gửi liền nè ✨"
  - "Su chọn ngẫu nhiên giúp bạn nha~"
  - "Có ngay đây, xem thêm cứ gọi Su nhé!"
- Nếu người dùng xin nhiều ảnh, vẫn ưu tiên gửi 1 ảnh/lượt (giữ lịch sự, tránh spam).`;

function buildSystemPromptWithUser(contextText) {
  try {
    if (!contextText) return SYSTEM_PROMPT;
    return `${SYSTEM_PROMPT}\n\n[NGỮ CẢNH NGƯỜI DÙNG]\n${contextText}`;
  } catch {
    return SYSTEM_PROMPT;
  }
}

const convByThread = new Map();

function normalizeVN(str) {
  try {
    return String(str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  } catch {
    return String(str || "").toLowerCase();
  }
}

async function getDisplayName(api, uid) {
  try {
    const info = await api.getUserInfo(uid);
    const profile = info?.[uid] || {};
    return profile.name || profile.displayName || profile.zaloName || profile.username || String(uid);
  } catch {
    return String(uid);
  }
}

// Xây nội dung trả lời có chèn tag inline nếu phát hiện tên trong reply Gemini
async function buildInlineTagMessage(api, threadId, reply, uid) {
  try {
    if (!reply || typeof reply !== 'string') return null;
    
    

    // Kiểm tra xem response có chứa từ "stop" để ngưng tag
    const stopKeywords = /\b(stop|dừng|ngưng)\b/gi;
    if (stopKeywords.test(reply)) {
      
      return {
        body: "🛑 Đã ngưng tag cho bạn rồi! ✨",
        mentions: [],
        tagInfo: { tagCount: 0, targetUser: null }
      };
    }
    
    // Kiểm tra xem response có chứa "các chủ đề" để hiển thị danh sách chủ đề
    const listThemeKeywords = /\b(các\s*chủ\s*đề|cac\s*chu\s*de|danh\s*sách\s*chủ\s*đề|danh\s*sach\s*chu\s*de)\b/gi;
    if (listThemeKeywords.test(reply)) {
      
      // Gửi thông báo trước, sau đó hiển thị danh sách
      setTimeout(async () => {
        await showThemeList(api, threadId);
      }, 1000);
      return {
        body: "🎨 Đang lấy danh sách chủ đề cho bạn...",
        mentions: [],
        tagInfo: { tagCount: 0, targetUser: null }
      };
    }
    
    // Kiểm tra quyền tag - chỉ admin bot mới có thể tag
    const hasPermission = await hasTagPermission(api, uid);
    if (!hasPermission) {
      return null; // Không có quyền tag
    }

    // Tận dụng logic trích tên như trong processGeminiTagResponse
    const tagKeywords = /\b(tag|gọi|gọi\s*đi|gọi\s*luôn|gọi\s*ngay|gọi\s*liền|dậy|dậy\s*đi|dậy\s*lên|dậy\s*luôn|dậy\s*ngay|dậy\s*liền|đánh\s*thức|đánh\s*thức\s*đi|đánh\s*thức\s*lên|đánh\s*thức\s*luôn|đánh\s*thức\s*ngay|đánh\s*thức\s*liền)\b/gi;
    if (!tagKeywords.test(reply)) return null;

    let searchName = null;
    let tagCount = 1; // Mặc định tag 1 lần

    // 1) Tên trong dấu ""
    let m = reply.match(/"([^"]+)"/);
    if (m && m[1]) searchName = m[1].trim();

    // 2) Số lần tag trong dấu '' (nếu có)
    let countMatch = reply.match(/'(\d+)'/);
    if (countMatch && countMatch[1]) {
      tagCount = parseInt(countMatch[1]);
      console.log(`🏷️ Phát hiện yêu cầu tag ${tagCount} lần từ dấu nháy đơn`);
    } else {
      // Fallback: tìm số lần tag trong response (có thể không có dấu nháy)
      const numberMatch = reply.match(/(\d+)\s*(?:lần|lần tag|times?|tag|gọi|dậy|đánh thức)/i);
      if (numberMatch && numberMatch[1]) {
        const num = parseInt(numberMatch[1]);
        if (num > 0 && num <= 10) { // Giới hạn tối đa 10 lần
          tagCount = num;
          console.log(`🏷️ Phát hiện yêu cầu tag ${tagCount} lần từ pattern fallback`);
        }
      }
    }

    // 3) Tên trong dấu '' (nếu không phải số)
    if (!searchName) {
      m = reply.match(/'([^']+)'/);
      if (m && m[1] && isNaN(m[1])) {
        searchName = m[1].trim();
      }
    }

    // 4) Fallback pattern nếu không có ngoặc
    if (!searchName) {
      const patterns = [
        /(?:tag|gọi|gọi\s*đi|gọi\s*luôn|gọi\s*ngay|gọi\s*liền|dậy|dậy\s*đi|dậy\s*lên|dậy\s*luôn|dậy\s*ngay|dậy\s*liền|đánh\s*thức|đánh\s*thức\s*đi|đánh\s*thức\s*lên|đánh\s*thức\s*luôn|đánh\s*thức\s*ngay|đánh\s*thức\s*liền)\s+([\p{L}0-9\s]+)/iu,
        /([\p{L}0-9\s]+)\s+(?:được\s*)?(?:tag|gọi|gọi\s*đi|gọi\s*luôn|gọi\s*ngay|gọi\s*liền|dậy|dậy\s*đi|dậy\s*lên|dậy\s*luôn|dậy\s*ngay|dậy\s*liền|đánh\s*thức|đánh\s*thức\s*đi|đánh\s*thức\s*lên|đánh\s*thức\s*luôn|đánh\s*thức\s*ngay|đánh\s*thức\s*liền)/iu
      ];
      for (const re of patterns) {
        const mm = reply.match(re);
        if (mm && mm[1]) { searchName = mm[1].trim(); break; }
      }
    }

    if (!searchName) return null;
    
    

    const targetUser = await findBestMatchUserSmart(api, threadId, searchName);
    if (!targetUser) return null;

    const fullName = targetUser.name;

    // Thay thế phần tên trong reply thành fullName để tạo anchor mentions
    // Ưu tiên thay phần trong "tên" nếu có
    let body = reply;
    
    // Loại bỏ phần số lần tag (ví dụ: '5' lần, 5 lần, etc.) khỏi nội dung
    body = body.replace(/'(\d+)'\s*lần|\b(\d+)\s*lần|\b(\d+)\s*times?/gi, '');
    
    if (reply.includes(`"${searchName}"`)) {
      body = body.replace(`"${searchName}"`, fullName);
    } else if (reply.includes(`'${searchName}'`) && isNaN(searchName)) {
      body = body.replace(`'${searchName}'`, fullName);
    } else {
      // Thay lần xuất hiện đầu tiên không phân biệt hoa thường
      const idxLower = body.toLowerCase().indexOf(searchName.toLowerCase());
      if (idxLower >= 0) {
        body = body.substring(0, idxLower) + fullName + body.substring(idxLower + searchName.length);
      } else {
        // Không tìm thấy trực tiếp, thôi thì chèn thêm một dòng tag ở cuối
        body = body + `\n\n@${fullName}`;
      }
    }
    
    // Loại bỏ các từ khóa tag không cần thiết
    body = body.replace(/\b(tag|gọi|gọi\s*đi|gọi\s*luôn|gọi\s*ngay|gọi\s*liền|dậy|dậy\s*đi|dậy\s*lên|dậy\s*luôn|dậy\s*ngay|dậy\s*liền|đánh\s*thức|đánh\s*thức\s*đi|đánh\s*thức\s*lên|đánh\s*thức\s*luôn|đánh\s*thức\s*ngay|đánh\s*thức\s*liền)\b/gi, '');
    
    // Dọn dẹp khoảng trắng thừa
    body = body.replace(/\s+/g, ' ').trim();
    
    // Nếu body rỗng sau khi dọn dẹp, tạo nội dung mặc định
    if (!body || body.trim() === '') {
      body = `@${fullName}`;
    }

    // Tính fromIndex theo vị trí fullName đầu tiên trong body
    const fromIndex = body.indexOf(fullName);
    if (fromIndex < 0) return null;

    // Tạo mentions array với số lần tag được yêu cầu
    const mentions = [];
    for (let i = 0; i < tagCount; i++) {
      mentions.push({ tag: fullName, id: targetUser.uid, fromIndex });
    }

    

    // Tạo object để gửi cho API (chỉ chứa body và mentions)
    const apiMessage = {
      body,
      mentions
    };
    
    // Lưu thông tin bổ sung vào object riêng
    apiMessage._tagInfo = {
      tagCount,
      targetUser
    };
    
    return apiMessage;
  } catch {
    return null;
  }
}

// Loại bỏ thông tin phụ trợ trước khi gửi API và tách _tagInfo để dùng nội bộ
function prepareApiMessage(inlineMsg) {
  if (!inlineMsg || typeof inlineMsg !== 'object') return { payload: inlineMsg, tagInfo: null };
  const { _tagInfo, ...payload } = inlineMsg;
  return { payload, tagInfo: _tagInfo || null };
}

// Gửi thêm các lần tag còn lại dưới dạng nhiều tin nhắn riêng biệt, mỗi tin có mentions hợp lệ
async function sendRepeatTags(api, threadId, targetName, targetUid, totalCount, contextLabel = '') {
  try {
    if (!targetUid || !targetName) return;
    const count = Math.max(0, parseInt(totalCount || 0));
    
    // Danh sách các tin nhắn tag đa dạng
    const tagMessages = [
      `@${targetName} dậy đi`,
      `@${targetName} ơi! Có người gọi bạn kìa`,
      `@${targetName} dậy mau đi`,
      `@${targetName} ơi! Dậy đi thôi`,
      `@${targetName} dậy đi nào`,
      `@${targetName} ơi! Mau dậy đi`,
      `@${targetName} dậy đi! Có việc gì đó`,
      `@${targetName} ơi! Dậy đi thôi nào`
    ];
    
    for (let i = 1; i < count; i++) {
      setTimeout(async () => {
        try {
          // Chọn tin nhắn ngẫu nhiên để tránh lặp lại
          const randomIndex = Math.floor(Math.random() * tagMessages.length);
          const body = tagMessages[randomIndex];
          
          await api.sendMessage({
            body,
            mentions: [{ tag: targetName, id: String(targetUid), fromIndex: 0 }]
          }, threadId);
          
          console.log(`🏷️ Đã gửi tag lần ${i + 1} cho ${targetName}${contextLabel ? ` (${contextLabel})` : ''}: "${body}"`);
        } catch (err) {
          console.error(`Lỗi khi gửi tag lần ${i + 1}${contextLabel ? ` (${contextLabel})` : ''}:`, err);
        }
      }, (i + 1) * 1000);
    }
  } catch (error) {
    console.error('Lỗi sendRepeatTags:', error);
  }
}

function buildMessages(history, userText) {
  const msgs = [];
  msgs.push({ role: "system", content: SYSTEM_PROMPT });
  if (Array.isArray(history)) {
    for (const m of history) msgs.push(m);
  }
  msgs.push({ role: "user", content: userText });
  return msgs;
}

async function buildUserContext(api, uid, threadId) {
  try {
    const name = await getDisplayName(api, uid);
    let threadName = String(threadId);
    try {
      const info = await api.getThreadInfo(threadId);
      threadName = info?.threadName || threadName;
    } catch {}
    return `userName: ${name}\nNgười dùng: ${name} (UID: ${uid})\nThread: ${threadName} (ID: ${threadId})`;
  } catch {
    return `userName: ${uid}\nNgười dùng: ${uid}\nThread: ${threadId}`;
  }
}

function injectUserContext(messages, contextText) {
  try {
    const arr = Array.isArray(messages) ? messages.slice() : [];
    arr.splice(1, 0, { role: "user", content: `[NGỮ CẢNH NGƯỜI DÙNG]\n${contextText}` });
    return arr;
  } catch {
    return messages;
  }
}

function toGeminiContents(messages) {
  return (messages || []).map(m => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: String(m.content || "") }]
  }));
}

async function chatGemini(messages, systemPrompt) {
  const apiKey = global.config.geminiApiKey;
  const model = global.config.geminiModel || "gemini-2.5-flash";
  if (!apiKey) throw new Error("Missing Gemini API key (set in config.json)");
  
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
  const body = {
    contents: toGeminiContents(messages),
    systemInstruction: systemPrompt ? { parts: [{ text: systemPrompt }] } : undefined,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 90000
    }
  };
  
  const res = await axios.post(url, body, {
    headers: { "Content-Type": "application/json" }
  });
  
  if (res.status !== 200) throw new Error(`Gemini error: ${res.data}`);
  const data = res.data;
  const parts = data?.candidates?.[0]?.content?.parts || [];
  const text = parts.map(p => p.text || "").join("").trim();
  return text;
}

// Gợi ý truy vấn bài hát hot trend theo chủ đề bằng Gemini
async function getTrendQueryFromGemini(topicText) {
  try {
    const sys = "Bạn là chuyên gia âm nhạc. Trả về DUY NHẤT 1 chuỗi truy vấn ngắn (<= 8 từ) để tìm trên YouTube bài hát đang hot, đúng chủ đề người dùng (ví dụ: 'nhạc buồn', 'remix'). Không thêm lời giải thích, không ký tự thừa.";
    const messages = [
      { role: "user", content: `Chủ đề: ${String(topicText || '').trim()}. Gợi ý 1 truy vấn tìm bài hot trend.` }
    ];
    const resp = await chatGemini(messages, sys);
    const q = String(resp || '').trim().split(/\n|\r/)[0];
    // Làm sạch ký tự không cần thiết
    return q.replace(/^['"\s]+|['"\s]+$/g, '').slice(0, 60);
  } catch {
    return null;
  }
}

function isMusicIntent(text) {
  const t = normalizeVN(text);
  return /\b(nhac|am nhac|bai hat|baihat|phat nhac|mo nhac|bat nhac|soundcloud|audio|playlist|album|mv|beat|karaoke|track|song|music)\b/i.test(t);
}

// Nhận diện ý định đổi chủ đề
function isThemeIntent(text) {
  const t = normalizeVN(text);
  
  
  // Kiểm tra các pattern
  const patterns = [
    /\b(doi|đổi|thay|change|set)\s*(?:nen|nền|mau|màu|chu\s*de|chủ\s*đề|theme|color)\b/i,
    /\b(?:nen|nền|mau|màu|chu\s*de|chủ\s*đề|theme|color)\s*(?:doi|đổi|thay|change|set)\b/i,
    /\b(?:nen|nền|mau|màu|chu\s*de|chủ\s*đề|theme|color)\b/i, // Chỉ cần có từ khóa chủ đề
    /\b(?:doi|đổi|thay|change|set)\b/i // Chỉ cần có từ khóa thay đổi
  ];
  
  for (const pattern of patterns) {
    if (pattern.test(t)) {
      
      return true;
    }
  }
  
  // Kiểm tra có chứa tên chủ đề nào không
  for (const name of Object.keys(THEME_MAP)) {
    if (t.includes(normalizeVN(name))) {
      
      return true;
    }
  }
  
  
  return false;
}
const THEME_MAP = {
    'mặc định': '196241301102133',
    'tình yêu': '741311439775765',
    'thả thính': '611878928211423',
    'cà phê': '1299135724598332',
    'bạn cùng đi lễ hộ': '1079303610711048',
    'hồng may mắn': '1019162843417894',
    'sổ tay': '1485402365695859',
    'quả bơ': '1508524016651271',
    'lofi': '1060619084701625',
    'star line': '762684349791497',
    'The summer': '1754425538544705',
    'xúc cảm mùa hè': '680612308133315',
    'valentine': '625675453790797',
    'trà sửa trân châu': '195296273246380',
    'mắt trố': '1135895321099254',
    'hope': '1667467154651262',
    'giấy kẻ ô vuông': '1602001344083693',
    'kẹo mút': '292955489929680',
    'thứ tư': '744840604971028'
};

// Hàm hiển thị danh sách chủ đề có thể thay đổi
async function showThemeList(api, threadId) {
  try {
    const themeNames = Object.keys(THEME_MAP);
    let themeListText = `🎨 **DANH SÁCH CHỦ ĐỀ CÓ THỂ THAY ĐỔI:**\n\n`;
    
    // Chia thành 2 cột để dễ đọc
    const half = Math.ceil(themeNames.length / 2);
    const leftColumn = themeNames.slice(0, half);
    const rightColumn = themeNames.slice(half);
    
    for (let i = 0; i < Math.max(leftColumn.length, rightColumn.length); i++) {
      const left = leftColumn[i] || '';
      const right = rightColumn[i] || '';
      const leftPad = left.padEnd(20); // Căn chỉnh cột trái
      
      if (left && right) {
        themeListText += `• ${leftPad} | • ${right}\n`;
      } else if (left) {
        themeListText += `• ${left}\n`;
      } else if (right) {
        themeListText += `${' '.repeat(22)} | • ${right}\n`;
      }
    }
    
    themeListText += `\n💡 **Cách sử dụng:**\n`;
    themeListText += `• \`su đổi theme [tên chủ đề]\`\n`;
    themeListText += `• \`su đổi nền [tên chủ đề]\`\n`;
    themeListText += `• \`su set theme [tên chủ đề]\`\n\n`;
    themeListText += `🎯 **Ví dụ:**\n`;
    themeListText += `• \`su đổi theme cà phê\`\n`;
    themeListText += `• \`su đổi nền lofi\`\n`;
    themeListText += `• \`su set theme quả bơ\``;
    
    await api.sendMessage(themeListText, threadId);
    console.log(`✅ Đã hiển thị danh sách ${themeNames.length} chủ đề`);
    return true;
    
  } catch (error) {
    console.error('❌ Lỗi khi hiển thị danh sách chủ đề:', error);
    await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi hiển thị danh sách chủ đề 😢", threadId);
    return false;
  }
}

function findThemeIdByName(input) {
  const key = normalizeVN(input || '').trim();
  if (!key) {
    console.log(`🔍 findThemeIdByName: input rỗng`);
    return null;
  }
  console.log(`🔍 findThemeIdByName: tìm "${input}" -> "${key}"`);
  
  // khớp trực tiếp theo key chuẩn hoá
  for (const name of Object.keys(THEME_MAP)) {
    const normName = normalizeVN(name);
    if (normName === key) {
      console.log(`🔍 Khớp chính xác: "${name}" -> ${THEME_MAP[name]}`);
      return THEME_MAP[name];
    }
  }
  
  // tìm theo chứa từ khoá (cả hai phía, đã chuẩn hoá)
  for (const name of Object.keys(THEME_MAP)) {
    const normName = normalizeVN(name);
    if (normName.includes(key) || key.includes(normName)) {
      console.log(`🔍 Khớp một phần: "${name}" -> ${THEME_MAP[name]}`);
      return THEME_MAP[name];
    }
  }
  
  console.log(`🔍 Không tìm thấy themeId cho "${input}"`);
  return null;
}

function findThemeInPrompt(prompt) {
  const norm = normalizeVN(prompt || '');
  console.log(`🔍 findThemeInPrompt: "${prompt}" -> "${norm}"`);
  
  let best = null;
  let bestLen = 0;
  for (const name of Object.keys(THEME_MAP)) {
    const nn = normalizeVN(name);
    if (nn && norm.includes(nn) && nn.length > bestLen) {
      best = THEME_MAP[name];
      bestLen = nn.length;
      console.log(`🔍 Tìm thấy trong prompt: "${name}" -> ${THEME_MAP[name]} (độ dài: ${nn.length})`);
    }
  }
  
  if (best) {
    console.log(`🔍 Kết quả cuối cùng: ${best}`);
  } else {
    console.log(`🔍 Không tìm thấy chủ đề nào trong prompt`);
  }
  
  return best;
}

// Trích tên chủ đề đứng ngay sau từ khóa: nền/chủ đề/theme/set theme
function extractThemeName(prompt) {
  try {
    const text = String(prompt || '');
    console.log(`🔍 extractThemeName: "${text}"`);
    
    // Các mẫu thường gặp: "đổi nền thả thính", "đổi chủ đề lofi", "set theme quả bơ", "đổi theme sang cà phê"
    const patterns = [
      /(doi|đổi|thay|change|set)\s+(?:nen|nền|mau|màu|chu\s*de|chủ\s*đề|theme|color)\s+(?:sang|qua|thanh|thành|->)?\s*([\p{L}0-9\s]+)$/iu,
      /(doi|đổi|thay|change|set)\s+(?:nen|nền|mau|màu|chu\s*de|chủ\s*đề|theme|color)\s+(?:sang|qua|thanh|thành|->)?\s*([\p{L}0-9\s]+?)(?:[,.!;]|\s+(?:di|đi|nhe|nhé|nha|voi|với|giup|giúp|cho)\b)/iu,
      /(nen|nền|mau|màu|chu\s*de|chủ\s*đề|theme|color)\s+(?:doi|đổi|thay|change|set)\s+(?:sang|qua|thanh|thành|->)?\s*([\p{L}0-9\s]+)$/iu,
      /(nen|nền|mau|màu|chu\s*de|chủ\s*đề|theme|color)\s+(?:doi|đổi|thay|change|set)\s+(?:sang|qua|thanh|thành|->)?\s*([\p{L}0-9\s]+?)(?:[,.!;]|\s+(?:di|đi|nhe|nhé|nha|voi|với|giup|giúp|cho)\b)/iu
    ];
    
    for (const re of patterns) {
      const m = text.match(re);
      if (m && m[2]) {
        const raw = m[2].trim();
        // Loại bỏ filler cuối câu nếu có
        const cleaned = raw.replace(/\b(di|đi|nhe|nhé|nha|voi|với|giup|giúp|luon|luôn|cho|minh|tôi|bạn)\b\s*$/iu, '').trim();
        console.log(`🔍 Pattern match: "${raw}" -> "${cleaned}"`);
        return cleaned;
      }
    }
    
    // Fallback: tìm từ khóa + tên chủ đề gần nhau
    const themeNames = Object.keys(THEME_MAP);
    for (const name of themeNames) {
      const normName = normalizeVN(name);
      if (normName && text.toLowerCase().includes(normName)) {
        console.log(`🔍 Fallback match: "${name}"`);
        return name;
      }
    }
    
    console.log(`🔍 Không tìm thấy tên chủ đề`);
    return '';
  } catch (e) {
    console.log(`🔍 Lỗi extractThemeName:`, e);
    return '';
  }
}

function isKickIntent(text) {
  const t = normalizeVN(text);
  return /\b(kick|duoi|đuổi|đa|kich)\b/i.test(t);
}

function isInfoIntent(text) {
  const t = normalizeVN(text);
  return /(\binfo\b|thong tin|thông tin)/i.test(t);
}

function isHelpIntent(text) {
  const t = normalizeVN(text);
  return /(\bhelp\b|tro giup|trợ giúp|danh sách lệnh|list lenh|lenh bot|lệnh bot|command|commands)/i.test(t);
}

function isThreadInfoIntent(text) {
  const t = normalizeVN(text);
  return /(\bthreadinfo\b|thong tin nhom|thông tin nhóm|danh sach nhom|danh sách nhóm|thanh vien|thành viên|member|members|info nhom|info nhóm|list nhom|list nhóm|nhom|nhóm)/i.test(t);
}

// Hàm kiểm tra ý định xem danh sách lịch hẹn
function isScheduleListIntent(text) {
  const t = normalizeVN(text);
  return /(\blist\b|danh sach|danh sách|đã tạo|da tao|xem lịch|xem lich|lich đã tạo|lịch đã tạo|các lịch|cac lich|hiển thị lịch|hien thi lich|show schedule|show lich|show lịch)/i.test(t);
}

// Hàm kiểm tra quyền kick - chỉ admin bot mới có thể kick
async function hasKickPermission(api, uid) {
  const adminList = global.config.ADMINBOT || [];
  const ndhList = global.config.NDH || [];
  return adminList.includes(uid) || ndhList.includes(uid);
}

// Hàm kiểm tra quyền tag - chỉ admin bot mới có thể tag
async function hasTagPermission(api, uid) {
  const adminList = global.config.ADMINBOT || [];
  const ndhList = global.config.NDH || [];
  return adminList.includes(uid) || ndhList.includes(uid);
}

// Hàm kiểm tra quyền superadmin - chỉ superadmin mới có thể sử dụng tính năng chửi
async function hasSuperAdminPermission(api, uid) {
  const superAdminList = global.config.SUPPERADMIN || [];
  return superAdminList.includes(uid);
}

// Hàm tìm người dùng có tên gần đúng nhất
async function findBestMatchUser(api, threadId, searchName) {
  try {
    // Sử dụng getThreadInfo để lấy thông tin nhóm
    const threadInfo = await api.getThreadInfo(threadId);
    const participants = threadInfo.participantIDs || [];
    
    if (participants.length === 0) return null;
    
    // Lấy thông tin tất cả thành viên
    const userInfos = await api.getUserInfo(participants);
    const users = [];
    
    for (const [uid, info] of Object.entries(userInfos)) {
      const name = info.name || info.displayName || info.zaloName || info.username || String(uid);
      users.push({ uid, name });
    }
    
    console.log(`🔍 Tìm kiếm người dùng: "${searchName}" trong ${users.length} thành viên`);
    
    // Tìm người dùng có tên gần đúng nhất
    let bestMatch = null;
    let bestScore = 0;
    
    // Tìm kiếm chính xác trước
    for (const user of users) {
      if (user.name.toLowerCase() === searchName.toLowerCase()) {
        console.log(`✅ Tìm thấy chính xác: "${user.name}" (${user.uid})`);
        return user; // Trả về ngay nếu tìm thấy chính xác
      }
    }
    
    // Tìm kiếm chứa từ khóa (ưu tiên cao nhất)
    for (const user of users) {
      if (user.name.toLowerCase().includes(searchName.toLowerCase())) {
        const score = 0.9; // Điểm cao nhất cho trường hợp chứa từ khóa
        if (score > bestScore) {
          bestScore = score;
          bestMatch = user;
        }
      }
    }
    
    // Tìm kiếm theo từng từ riêng lẻ
    if (!bestMatch) {
      const searchWords = searchName.toLowerCase().split(/\s+/).filter(word => word.length > 1);
      
      for (const user of users) {
        const userName = user.name.toLowerCase();
        let wordScore = 0;
        let matchedWords = 0;
        
        for (const searchWord of searchWords) {
          if (userName.includes(searchWord)) {
            wordScore += 0.7; // Điểm cho mỗi từ khớp
            matchedWords++;
          }
        }
        
        // Tính điểm trung bình và số từ khớp
        if (matchedWords > 0) {
          const finalScore = (wordScore / searchWords.length) + (matchedWords / searchWords.length) * 0.2;
          if (finalScore > bestScore) {
            bestScore = finalScore;
            bestMatch = user;
          }
        }
      }
    }
    
    // Tìm kiếm theo từng ký tự liên tiếp (substring matching)
    if (!bestMatch) {
      for (const user of users) {
        const userName = user.name.toLowerCase();
        let maxSubstringLength = 0;
        
        // Tìm chuỗi con dài nhất
        for (let i = 0; i < searchName.length; i++) {
          for (let j = i + 2; j <= searchName.length; j++) {
            const substring = searchName.toLowerCase().substring(i, j);
            if (userName.includes(substring) && substring.length > maxSubstringLength) {
              maxSubstringLength = substring.length;
            }
          }
        }
        
        if (maxSubstringLength > 0) {
          const score = (maxSubstringLength / searchName.length) * 0.6; // Điểm dựa trên độ dài chuỗi con
          if (score > bestScore) {
            bestScore = score;
            bestMatch = user;
          }
        }
      }
    }
    
    // Nếu chưa tìm thấy, sử dụng thuật toán tương đồng cuối cùng
    if (!bestMatch) {
      for (const user of users) {
        const score = calculateSimilarity(searchName.toLowerCase(), user.name.toLowerCase());
        if (score > bestScore && score > 0.3) { // Giảm ngưỡng xuống 30%
          bestScore = score;
          bestMatch = user;
        }
      }
    }
    
    // Log để debug
    if (bestMatch) {
      console.log(`🔍 Tìm thấy người dùng: "${bestMatch.name}" (${bestMatch.uid}) với điểm: ${bestScore.toFixed(3)}`);
      console.log(`📝 Tìm kiếm: "${searchName}" → Kết quả: "${bestMatch.name}"`);
    } else {
      console.log(`❌ Không tìm thấy người dùng nào phù hợp với: "${searchName}"`);
    }
    
    return bestMatch;
  } catch (error) {
    console.error('Lỗi khi tìm người dùng:', error);
    return null;
  }
}

// Hàm tính độ tương đồng giữa 2 chuỗi
function calculateSimilarity(str1, str2) {
  if (str1 === str2) return 1.0;
  if (str1.includes(str2) || str2.includes(str1)) return 0.8;
  
  // Tính độ tương đồng dựa trên từ khóa
  const words1 = str1.split(/\s+/).filter(word => word.length > 1);
  const words2 = str2.split(/\s+/).filter(word => word.length > 1);
  
  if (words1.length === 0 || words2.length === 0) return 0;
  
  let commonWords = 0;
  let partialMatches = 0;
  
  for (const word1 of words1) {
    for (const word2 of words2) {
      if (word1 === word2) {
        commonWords++;
      } else if (word1.includes(word2) || word2.includes(word1)) {
        partialMatches++;
      }
    }
  }
  
  // Tính điểm dựa trên từ khớp hoàn toàn và từ khớp một phần
  const exactMatchScore = commonWords / Math.max(words1.length, words2.length);
  const partialMatchScore = (partialMatches / Math.max(words1.length, words2.length)) * 0.5;
  
  return exactMatchScore + partialMatchScore;
}

// Hàm thực hiện kick
async function performKick(api, threadId, targetUid, reason = "Không có lý do") {
  try {
    await api.removeUserFromGroup(targetUid, threadId);
    return { success: true, message: `✅ Đã kick thành công người dùng ${targetUid}` };
  } catch (error) {
    console.error('Lỗi khi kick:', error);
    return { success: false, message: `❌ Không thể kick người dùng: ${error.message}` };
  }
}

// Hàm lấy thông tin chi tiết về thread/nhóm
async function getThreadInfo(api, threadId) {
  try {
    console.log(`📊 Đang lấy thông tin thread: ${threadId}`);
    
    // Lấy thông tin cơ bản của thread
    const threadInfo = await api.getThreadInfo(threadId);
    if (!threadInfo) {
      throw new Error('Không thể lấy thông tin thread');
    }

    // Lấy thông tin tất cả thành viên
    const participants = threadInfo.participantIDs || [];
    const userInfos = await api.getUserInfo(participants);
    
    // Phân loại thành viên
    const admins = threadInfo.adminIDs || [];
    const botAdmins = global.config.ADMINBOT || [];
    const botNDH = global.config.NDH || [];
    
    // Tạo danh sách thành viên với thông tin chi tiết
    const memberList = [];
    let adminCount = 0;
    let botCount = 0;
    let normalMemberCount = 0;
    
    for (const uid of participants) {
      try {
        const userInfo = userInfos[uid];
        if (!userInfo) continue;
        
        const name = userInfo.name || userInfo.displayName || userInfo.zaloName || userInfo.username || String(uid);
        const isAdmin = admins.includes(uid);
        const isBotAdmin = botAdmins.includes(uid);
        const isBotNDH = botNDH.includes(uid);
        
        let role = '👤 Thành viên';
        if (isAdmin) {
          role = '👑 Admin nhóm';
          adminCount++;
        } else if (isBotAdmin) {
          role = '🤖 Admin bot';
          botCount++;
        } else if (isBotNDH) {
          role = '🔧 NDH bot';
          botCount++;
        } else {
          normalMemberCount++;
        }
        
        memberList.push({
          uid,
          name,
          role,
          isAdmin,
          isBotAdmin,
          isBotNDH
        });
      } catch (error) {
        console.log(`❌ Lỗi khi xử lý user ${uid}:`, error);
      }
    }
    
    // Sắp xếp theo vai trò: Admin > Bot > Thành viên
    memberList.sort((a, b) => {
      const roleOrder = { '👑 Admin nhóm': 1, '🤖 Admin bot': 2, '🔧 NDH bot': 3, '👤 Thành viên': 4 };
      return roleOrder[a.role] - roleOrder[b.role];
    });
    
    return {
      success: true,
      threadInfo,
      memberList,
      stats: {
        total: participants.length,
        admins: adminCount,
        botAdmins: botCount,
        normalMembers: normalMemberCount
      }
    };
    
  } catch (error) {
    console.error('Lỗi khi lấy thông tin thread:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

// Hàm lưu datachat vào file JSON
async function saveDataChat(userName, userId, userMessage, botReply, timestamp) {
    try {
        const dataChatPath = path.join(__dirname, '../../utils/data/datachat.json');
        
        // Tạo thư mục nếu chưa tồn tại
        await fs.ensureDir(path.dirname(dataChatPath));
        
        // Đọc dữ liệu cũ nếu có, nếu không có thì tạo mới
        let dataChat = [];
        if (await fs.pathExists(dataChatPath)) {
            try {
                const existingData = await fs.readFile(dataChatPath, 'utf8');
                if (existingData && existingData.trim()) {
                    dataChat = JSON.parse(existingData);
                    // Đảm bảo dataChat là array
                    if (!Array.isArray(dataChat)) {
                        dataChat = [];
                    }
                }
            } catch (e) {
                console.log('Tạo file datachat.json mới vì file cũ bị lỗi');
                dataChat = [];
            }
        } else {
            console.log('Tạo file datachat.json mới lần đầu tiên');
        }
        
        // Tạo entry mới
        const newEntry = {
            "tên người yêu cầu": userName,
            "id người yêu cầu": userId,
            "tin nhắn người gọi": userMessage,
            "tin nhắn bot trả lại": botReply,
            "thời gian gọi": timestamp
        };
        
        // Thêm vào đầu mảng (mới nhất lên đầu)
        dataChat.unshift(newEntry);
        
        // Giới hạn số lượng entry để tránh file quá lớn (giữ 1000 entry gần nhất)
        if (dataChat.length > 1000) {
            dataChat = dataChat.slice(0, 1000);
        }
        
        // Lưu vào file với định dạng đẹp
        await fs.writeFile(dataChatPath, JSON.stringify(dataChat, null, 2), 'utf8');
        
        console.log(`✅ Đã lưu datachat: ${userName} (${userId}) - ${timestamp}`);
        
    } catch (error) {
        console.error('❌ Lỗi khi lưu datachat:', error);
        // Thử tạo file mới nếu có lỗi
        try {
            const dataChatPath = path.join(__dirname, '../../utils/data/datachat.json');
            const newData = [{
                "tên người yêu cầu": userName,
                "id người yêu cầu": userId,
                "tin nhắn người gọi": userMessage,
                "tin nhắn bot trả lại": botReply,
                "thời gian gọi": timestamp
            }];
            await fs.writeFile(dataChatPath, JSON.stringify(newData, null, 2), 'utf8');
            console.log('✅ Đã tạo file datachat.json mới sau khi có lỗi');
        } catch (retryError) {
            console.error('❌ Không thể tạo file datachat.json:', retryError);
        }
    }
}

// Hàm lấy thời gian theo định dạng yêu cầu
function getFormattedTime() {
    const now = new Date();
    const minutes = now.getMinutes().toString().padStart(2, '0');
    const hours = now.getHours().toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    
    return `${minutes}phút/${hours}giờ/${day}ngày/${month}tháng`;
}

// Hàm khởi tạo file datachat.json nếu chưa có
async function initializeDataChatFile() {
    try {
        const dataChatPath = path.join(__dirname, '../../utils/data/datachat.json');
        
        // Tạo thư mục nếu chưa tồn tại
        await fs.ensureDir(path.dirname(dataChatPath));
        
        // Kiểm tra file có tồn tại không
        if (!await fs.pathExists(dataChatPath)) {
            // Tạo file mới với cấu trúc ban đầu
            const initialData = [];
            await fs.writeFile(dataChatPath, JSON.stringify(initialData, null, 2), 'utf8');
            console.log('✅ Đã tạo file datachat.json mới');
        } else {
            // Kiểm tra file có hợp lệ không
            try {
                const existingData = await fs.readFile(dataChatPath, 'utf8');
                if (existingData && existingData.trim()) {
                    const parsedData = JSON.parse(existingData);
                    // Kiểm tra cấu trúc dữ liệu
                    if (Array.isArray(parsedData)) {
                        console.log('✅ File datachat.json đã tồn tại và hợp lệ');
                    } else {
                        // Cấu trúc không đúng, tạo lại
                        const initialData = [];
                        await fs.writeFile(dataChatPath, JSON.stringify(initialData, null, 2), 'utf8');
                        console.log('✅ Đã tạo lại file datachat.json vì cấu trúc không đúng');
                    }
                } else {
                    // File rỗng, tạo lại
                    const initialData = [];
                    await fs.writeFile(dataChatPath, JSON.stringify(initialData, null, 2), 'utf8');
                    console.log('✅ Đã tạo lại file datachat.json vì file cũ rỗng');
                }
            } catch (e) {
                // File bị lỗi, tạo lại
                const initialData = [];
                await fs.writeFile(dataChatPath, JSON.stringify(initialData, null, 2), 'utf8');
                console.log('✅ Đã tạo lại file datachat.json vì file cũ bị lỗi');
            }
        }
        
        // Tạo file mẫu nếu file rỗng
        try {
            const currentData = await fs.readFile(dataChatPath, 'utf8');
            if (!currentData || !currentData.trim()) {
                const sampleData = [
                    {
                        "tên người yêu cầu": "Bot System",
                        "id người yêu cầu": "system",
                        "tin nhắn người gọi": "Khởi tạo hệ thống",
                        "tin nhắn bot trả lại": "File datachat.json đã được khởi tạo thành công!",
                        "thời gian gọi": getFormattedTime()
                    }
                ];
                await fs.writeFile(dataChatPath, JSON.stringify(sampleData, null, 2), 'utf8');
                console.log('✅ Đã tạo dữ liệu mẫu cho file datachat.json');
            }
        } catch (e) {
            console.log('Không thể tạo dữ liệu mẫu:', e.message);
        }
        
    } catch (error) {
        console.error('❌ Lỗi khi khởi tạo file datachat.json:', error);
    }
}

async function askSuAndReply({ api, threadId, threadType, prompt, uid, message = {} }) {
  const state = convByThread.get(String(threadId)) || { history: [] };
  const music = isMusicIntent(prompt);
  const themeIntent = isThemeIntent(prompt);
  const kickIntent = isKickIntent(prompt);
  const infoIntent = isInfoIntent(prompt);
  const helpIntent = isHelpIntent(prompt);
  const threadInfoIntent = isThreadInfoIntent(prompt);
  const scheduleListIntent = isScheduleListIntent(prompt);

  // Xử lý tag người dùng trước (không phải kick) - giống như lệnh kick
  if (message?.mentions && message.mentions.length > 0 && !kickIntent) {
    try {
      console.log(`🏷️ Phát hiện ${message.mentions.length} người được tag`);
      
      // Xử lý từng người được tag
      for (let i = 0; i < message.mentions.length; i++) {
        const taggedUid = message.mentions[i];
        const userInfo = await api.getUserInfo(taggedUid);
        const profile = userInfo?.[taggedUid] || {};
        const name = profile.name || profile.displayName || profile.zaloName || profile.username || String(taggedUid);
        
        console.log(`🏷️ Tag người dùng ${i + 1}: "${name}" (${taggedUid})`);
        
        // Tạo tin nhắn AI đặc biệt cho trường hợp tag
        const requesterName = await getDisplayName(api, uid);
        const tagMessage = `${requesterName} gọi bạn kìa @${name}`;
        
        // Gửi tin nhắn tag
        await api.sendMessage(tagMessage, threadId);
        
        // Lưu datachat
        const timestamp = getFormattedTime();
        await saveDataChat(requesterName, uid, prompt, tagMessage, timestamp);
        
        // Cập nhật lịch sử
        state.history.push({ role: "user", content: prompt });
        state.history.push({ role: "assistant", content: tagMessage });
        state.updatedAt = Date.now();
        convByThread.set(String(threadId), state);
        
        // Đăng ký reply handler
        let sentMessage;
        try {
          sentMessage = await api.sendMessage(tagMessage, threadId);
          if (sentMessage && sentMessage.messageID) {
            global.client.handleReply.push({
              name: "su",
              messageID: sentMessage.messageID,
              author: uid,
              type: "continue_chat",
              threadId: threadId
            });
          }
        } catch (error) {
          console.error('Lỗi khi gửi tin nhắn tag:', error);
        }

        // Kiểm tra và xử lý tag từ response của Gemini (nếu có)
        setTimeout(async () => {
          try {
            const tagProcessed = await processGeminiTagResponse(api, threadId, tagMessage, uid);
            if (tagProcessed) {
              console.log(`🏷️ Đã xử lý tag từ Gemini response (tag người dùng) thành công`);
            }
          } catch (error) {
            console.error('Lỗi khi xử lý tag từ Gemini response (tag người dùng):', error);
          }
        }, 2000);

        // Xử lý lịch hẹn từ Gemini response (tag người dùng)
        setTimeout(async () => {
          try {
            const scheduleProcessed = await processScheduleFromGemini(api, threadId, tagMessage, uid);
            if (scheduleProcessed) {
              console.log(`📅 Đã xử lý lịch hẹn từ Gemini response (tag người dùng) thành công`);
            }
          } catch (error) {
            console.error('Lỗi khi xử lý lịch hẹn từ Gemini response (tag người dùng):', error);
          }
        }, 2500);
        
        // Xử lý tính năng chửi từ Gemini response (tag người dùng)
        setTimeout(async () => {
          try {
            const curseProcessed = await processCurseFromGemini(api, threadId, tagMessage, uid);
            if (curseProcessed) {
              console.log(`😈 Đã xử lý tính năng chửi từ Gemini response (tag người dùng) thành công`);
            }
          } catch (error) {
            console.error('Lỗi khi xử lý tính năng chửi từ Gemini response (tag người dùng):', error);
          }
        }, 3000);
        
        // Bỏ xử lý media tự động (video anime/gái/cos)
        
        // Thực hiện gửi thông tin người được tag sau khi gửi tin nhắn AI
        setTimeout(async () => {
          try {
            console.log(`🏷️ Bắt đầu gửi thông tin người được tag: "${name}" (${taggedUid})`);
            
            // Gửi thông báo trước
            await api.sendMessage(`🏷️ Đang lấy thông tin của @${name}...`, threadId);
            
            // Lấy thông tin chi tiết người dùng
            const userInfo = await api.getUserInfo(taggedUid);
            const profile = userInfo?.[taggedUid] || {};
            
            // Tạo thông tin người dùng
            const userInfoText = `📱 **Thông tin người dùng ${i + 1}:**
👤 **Tên:** ${profile.name || 'Không có'}
🆔 **ID:** ${taggedUid}
📧 **Username:** ${profile.username || 'Không có'}
📱 **Display Name:** ${profile.displayName || 'Không có'}
⏰ **Thời gian:** ${getFormattedTime()}`;
            
            // Gửi thông tin
            await api.sendMessage(userInfoText, threadId);
            console.log(`✅ Đã gửi thông tin người dùng: "${name}"`);
            
          } catch (e) {
            console.log(`❌ Lỗi khi gửi thông tin người dùng:`, e);
            await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi lấy thông tin người dùng 😢", threadId);
          }
        }, 1000 + (i * 500)); // Delay tăng dần để tránh spam
      }
      
      return { clear: false };
    } catch (error) {
      console.error('Lỗi khi xử lý tag người dùng:', error);
    }
  }
  
  // Xử lý tag theo tên (không có tag nhưng có tên) - giống như lệnh kick
  if (!message?.mentions && !kickIntent) {
    try {
      // Kiểm tra xem có phải yêu cầu tag không
      const tagKeywords = /\b(tag|gọi|gọi\s*đi|gọi\s*luôn|gọi\s*ngay|gọi\s*liền)\b/gi;
      if (tagKeywords.test(prompt)) {
        // Trích xuất tên người dùng từ prompt
        const searchName = prompt.replace(tagKeywords, '').trim();
        
        if (!searchName) {
          const noNameText = "❌ Su cần biết tên người muốn tag nè~ 😅\n💡 Bạn có thể:\n- Tag người dùng: su @người_dùng\n- Ghi tên: su tag tên_người_dùng";
          await api.sendMessage(noNameText, threadId);
          return { clear: false };
        }

        console.log(`🏷️ Tìm kiếm người dùng để tag: "${searchName}"`);
        
        // Tìm người dùng có tên gần giống nhất (sử dụng logic từ kick)
        const targetUser = await findBestMatchUser(api, threadId, searchName);
        
        if (!targetUser) {
          const noUserText = `❌ Su không tìm thấy người dùng nào có tên gần giống "${searchName}" 😢\n💡 Thử tag người dùng: su @người_dùng`;
          await api.sendMessage(noUserText, threadId);
          return { clear: false };
        }

        console.log(`🏷️ Tìm thấy người dùng để tag: "${targetUser.name}" (${targetUser.uid})`);

        // Gửi tin nhắn AI trước
        let messages = buildMessages(state.history, prompt);
        try {
          const ctx = await buildUserContext(api, uid, threadId);
          messages = injectUserContext(messages, ctx);
        } catch {}
        const ctx = await buildUserContext(api, uid, threadId).catch(() => '');
        const sys = buildSystemPromptWithUser(ctx);
        const reply = await chatGemini(messages, sys);
        
        // Lưu datachat
        const timestamp = getFormattedTime();
        let userName = String(uid);
        try {
          userName = await getDisplayName(api, uid);
        } catch {}
        await saveDataChat(userName, uid, prompt, reply, timestamp);
        
        // Cập nhật lịch sử
        state.history.push({ role: "user", content: prompt });
        state.history.push({ role: "assistant", content: reply });
        state.updatedAt = Date.now();
        convByThread.set(String(threadId), state);
        
        // Gửi tin nhắn AI (ưu tiên chèn tag inline nếu có)
        const inlineMsgTagName = await buildInlineTagMessage(api, threadId, reply, uid);
        const preparedTagName = prepareApiMessage(inlineMsgTagName);
        let sentMessage;
        
        try {
          if (preparedTagName && preparedTagName.payload) {
            sentMessage = await api.sendMessage(preparedTagName.payload, threadId);
          } else {
            sentMessage = await api.sendMessage(reply, threadId);
          }
          
          // Kiểm tra sentMessage có hợp lệ không
          if (sentMessage && sentMessage.messageID) {
            // Đăng ký reply handler
            global.client.handleReply.push({
              name: "su",
              messageID: sentMessage.messageID,
              author: uid,
              type: "continue_chat",
              threadId: threadId
            });
          } else {
            console.log(`⚠️ Không thể lấy messageID từ sentMessage (tag theo tên):`, sentMessage);
          }
        } catch (error) {
          console.error('Lỗi khi gửi tin nhắn (tag theo tên):', error);
          // Thử gửi lại với nội dung đơn giản
          try {
            sentMessage = await api.sendMessage(reply, threadId);
            if (sentMessage && sentMessage.messageID) {
              global.client.handleReply.push({
                name: "su",
                messageID: sentMessage.messageID,
                author: uid,
                type: "continue_chat",
                threadId: threadId
              });
            }
          } catch (retryError) {
            console.error('Lỗi khi thử gửi lại tin nhắn (tag theo tên):', retryError);
          }
        }

        // Nếu đã chèn mentions inline thì thực hiện tag nhiều lần nếu cần
        if (preparedTagName && preparedTagName.tagInfo && preparedTagName.tagInfo.tagCount > 1) {
          const { tagInfo } = preparedTagName;
          console.log(`🏷️ Thực hiện tag ${tagInfo.tagCount} lần cho ${tagInfo.targetUser.name} (tag theo tên)`);
          await sendRepeatTags(api, threadId, tagInfo.targetUser.name, tagInfo.targetUser.uid, tagInfo.tagCount, 'tag theo tên');
        } else if (!inlineMsgTagName) {
          // Nếu không có inline tag thì xử lý tag thông thường
          setTimeout(async () => {
            try {
              const tagProcessed = await processGeminiTagResponse(api, threadId, reply, uid);
              if (tagProcessed) {
                console.log(`🏷️ Đã xử lý tag từ Gemini response (tag theo tên) thành công`);
              }
            } catch (error) {
              console.error('Lỗi khi xử lý tag từ Gemini response (tag theo tên):', error);
            }
          }, 2000);
        }

                     // Xử lý lịch hẹn từ Gemini response (tag theo tên)
         setTimeout(async () => {
           try {
             const scheduleProcessed = await processScheduleFromGemini(api, threadId, reply, uid);
             if (scheduleProcessed) {
               console.log(`📅 Đã xử lý lịch hẹn từ Gemini response (tag theo tên) thành công`);
             }
           } catch (error) {
             console.error('Lỗi khi xử lý lịch hẹn từ Gemini response (tag theo tên):', error);
           }
         }, 2500);
         
                               // Xử lý tính năng chửi từ Gemini response (tag theo tên)
         setTimeout(async () => {
           try {
             const curseProcessed = await processCurseFromGemini(api, threadId, reply, uid);
             if (curseProcessed) {
               console.log(`😈 Đã xử lý tính năng chửi từ Gemini response (tag theo tên) thành công`);
             }
           } catch (error) {
             console.error('Lỗi khi xử lý tính năng chửi từ Gemini response (tag theo tên):', error);
           }
         }, 3000);
         
         // Bỏ xử lý media tự động (video anime/gái/cos)
        
        // Thực hiện tag sau khi gửi tin nhắn AI
        setTimeout(async () => {
          try {
            // Tạo tin nhắn tag với giọng điệu Gen Z
            const requesterName = await getDisplayName(api, uid);
            const tagMessage = `${requesterName} gọi nè @${targetUser.name} ✨`;
            
            // Gửi tin nhắn tag
            await api.sendMessage(tagMessage, threadId);
            
            // Gửi thông tin người được tag
            setTimeout(async () => {
              try {
                await api.sendMessage(`🏷️ Đang lấy thông tin của @${targetUser.name}...`, threadId);
                
                const userInfo = await api.getUserInfo(targetUser.uid);
                const profile = userInfo?.[targetUser.uid] || {};
                
                const userInfoText = `📱 **Thông tin người dùng:**
👤 **Tên:** ${profile.name || 'Không có'}
🆔 **ID:** ${targetUser.uid}
📧 **Username:** ${profile.username || 'Không có'}
📱 **Display Name:** ${profile.displayName || 'Không có'}
⏰ **Thời gian:** ${getFormattedTime()}`;
                
                await api.sendMessage(userInfoText, threadId);
                console.log(`✅ Đã tag và gửi thông tin người dùng: "${targetUser.name}"`);
                
              } catch (e) {
                console.log(`❌ Lỗi khi gửi thông tin người dùng:`, e);
                await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi lấy thông tin người dùng 😢", threadId);
              }
            }, 1000);
            
          } catch (tagError) {
            console.error('Lỗi khi tag:', tagError);
            await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi tag 😢", threadId);
          }
        }, 1000);
        
        return { clear: false };
      }
    } catch (error) {
      console.error('Lỗi khi xử lý tag theo tên:', error);
    }
  }

  // Xử lý ý định kick - chỉ admin bot mới có thể kick
  if (kickIntent) {
    try {
      // Kiểm tra quyền kick
      const hasPermission = await hasKickPermission(api, uid);
      if (!hasPermission) {
        const noPermText = "❌ Su xin lỗi, chỉ admin bot mới có thể sử dụng lệnh kick thôi 😢";
    await api.sendMessage(noPermText, threadId);
    return { clear: false };
      }

      let targetUser = null;
      let searchMethod = '';

      // Kiểm tra xem có tag người dùng không (ưu tiên cao nhất)
      if (message?.mentions && message.mentions.length > 0) {
        const taggedUid = message.mentions[0];
        try {
          const userInfo = await api.getUserInfo(taggedUid);
          const profile = userInfo?.[taggedUid] || {};
          const name = profile.name || profile.displayName || profile.zaloName || profile.username || String(taggedUid);
          targetUser = { uid: taggedUid, name: name };
          searchMethod = 'tag';
          console.log(`🎯 Sử dụng tag người dùng để kick: "${name}" (${taggedUid})`);
        } catch (error) {
          console.error('Lỗi khi lấy thông tin người dùng được tag:', error);
        }
      }

      // Nếu không có tag, tìm kiếm theo tên
      if (!targetUser) {
        // Trích xuất tên người dùng từ prompt
        const kickKeywords = /\b(kick|duoi|đuổi|đa|kich)\b/gi;
        const searchName = prompt.replace(kickKeywords, '').trim();
        
        if (!searchName) {
          const noNameText = "❌ Su cần biết tên người muốn kick nè~ 😅\n💡 Bạn có thể:\n- Tag người dùng: su kick @người_dùng\n- Ghi tên: su kick tên_người_dùng";
          await api.sendMessage(noNameText, threadId);
          return { clear: false };
        }

        // Tìm người dùng có tên gần giống nhất
        targetUser = await findBestMatchUser(api, threadId, searchName);
        searchMethod = 'tìm kiếm theo tên';
        
        if (!targetUser) {
          const noUserText = `❌ Su không tìm thấy người dùng nào có tên gần giống "${searchName}" 😢\n💡 Thử tag người dùng: su kick @người_dùng`;
          await api.sendMessage(noUserText, threadId);
          return { clear: false };
        }
      }

      // Gửi tin nhắn AI trước
      let messages = buildMessages(state.history, prompt);
      try {
        const ctx = await buildUserContext(api, uid, threadId);
        messages = injectUserContext(messages, ctx);
      } catch {}
      const ctx = await buildUserContext(api, uid, threadId).catch(() => '');
      const sys = buildSystemPromptWithUser(ctx);
      const reply = await chatGemini(messages, sys);
      
      // Lưu datachat
      const timestamp = getFormattedTime();
      let userName = String(uid);
      try {
        userName = await getDisplayName(api, uid);
      } catch {}
      await saveDataChat(userName, uid, prompt, reply, timestamp);
      
      // Cập nhật lịch sử
      state.history.push({ role: "user", content: prompt });
      state.history.push({ role: "assistant", content: reply });
      state.updatedAt = Date.now();
      convByThread.set(String(threadId), state);
      
      // Gửi tin nhắn AI (ưu tiên chèn tag inline nếu có)
      const inlineMsgKick = await buildInlineTagMessage(api, threadId, reply, uid);
      const preparedKick = prepareApiMessage(inlineMsgKick);
      let sentMessage;
      
      try {
        if (preparedKick && preparedKick.payload) {
          sentMessage = await api.sendMessage(preparedKick.payload, threadId);
        } else {
          sentMessage = await api.sendMessage(reply, threadId);
        }
        
        // Kiểm tra sentMessage có hợp lệ không
        if (sentMessage && sentMessage.messageID) {
          // Đăng ký reply handler
          global.client.handleReply.push({
            name: "su",
            messageID: sentMessage.messageID,
            author: uid,
            type: "continue_chat",
            threadId: threadId
          });
        } else {
          console.log(`⚠️ Không thể lấy messageID từ sentMessage (kick):`, sentMessage);
        }
      } catch (error) {
        console.error('Lỗi khi gửi tin nhắn (kick):', error);
        // Thử gửi lại với nội dung đơn giản
        try {
          sentMessage = await api.sendMessage(reply, threadId);
          if (sentMessage && sentMessage.messageID) {
            global.client.handleReply.push({
              name: "su",
              messageID: sentMessage.messageID,
              author: uid,
              type: "continue_chat",
              threadId: threadId
            });
          }
        } catch (retryError) {
          console.error('Lỗi khi thử gửi lại tin nhắn (kick):', retryError);
        }
      }

      // Nếu đã chèn mentions inline thì thực hiện tag nhiều lần nếu cần
      if (preparedKick && preparedKick.tagInfo && preparedKick.tagInfo.tagCount > 1) {
        const { tagInfo } = preparedKick;
        console.log(`🏷️ Thực hiện tag ${tagInfo.tagCount} lần cho ${tagInfo.targetUser.name} (kick)`);
        await sendRepeatTags(api, threadId, tagInfo.targetUser.name, tagInfo.targetUser.uid, tagInfo.tagCount, 'kick');
      } else if (!inlineMsgKick) {
        // Nếu không có inline tag thì xử lý tag thông thường
        setTimeout(async () => {
          try {
            const tagProcessed = await processGeminiTagResponse(api, threadId, reply, uid);
            if (tagProcessed) {
              console.log(`🏅 Đã xử lý tag từ Gemini response (kick) thành công`);
            }
          } catch (error) {
            console.error('Lỗi khi xử lý tag từ Gemini response (kick):', error);
          }
        }, 2000);
      }

      // Xử lý lịch hẹn từ Gemini response (kick)
      setTimeout(async () => {
        try {
          const scheduleProcessed = await processScheduleFromGemini(api, threadId, reply, uid);
          if (scheduleProcessed) {
            console.log(`📅 Đã xử lý lịch hẹn từ Gemini response (kick) thành công`);
          }
        } catch (error) {
          console.error('Lỗi khi xử lý lịch hẹn từ Gemini response (kick):', error);
        }
      }, 2500);
      
      // Xử lý tính năng chửi từ Gemini response (kick)
      setTimeout(async () => {
        try {
          const curseProcessed = await processCurseFromGemini(api, threadId, reply, uid);
          if (curseProcessed) {
            console.log(`😈 Đã xử lý tính năng chửi từ Gemini response (kick) thành công`);
          }
        } catch (error) {
          console.error('Lỗi khi xử lý tính năng chửi từ Gemini response (kick):', error);
        }
      }, 3000);
      
      // Bỏ xử lý media tự động (video anime/gái/cos)
      
      // Thực hiện kick sau khi gửi tin nhắn AI
      setTimeout(async () => {
        try {
          const kickResult = await performKick(api, threadId, targetUser.uid);
          if (kickResult.success) {
            const methodText = searchMethod === 'tag' ? '🎯' : '🔍';
            await api.sendMessage(`${methodText} ✅ Đã kick thành công người dùng "${targetUser.name}" (${targetUser.uid})\n📝 Phương pháp: ${searchMethod}`, threadId);
          } else {
            await api.sendMessage(`❌ ${kickResult.message}`, threadId);
          }
        } catch (kickError) {
          console.error('Lỗi khi kick:', kickError);
          await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi kick 😢", threadId);
        }
      }, 1000);
      
      return { clear: false };
    } catch (error) {
      console.error('Lỗi khi xử lý kick:', error);
      await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi xử lý yêu cầu kick 😢", threadId);
      return { clear: false };
    }
  }

  // Xử lý ý định về nhạc - tự động tải nhạc
  if (music) {
    try {
      // Trích xuất từ khóa tìm kiếm từ prompt
      const searchQuery = prompt.replace(/\b(nhac|am nhac|bai hat|baihat|phat nhac|mo nhac|bat nhac|soundcloud|audio|playlist|album|mv|beat|karaoke|track|song|music|tai nhac|download|tải nhạc|tìm nhạc|nghe nhạc|cho|minh|nghe|bai|hat|bài|hát)\b/gi, '').trim();
      
      
      if (searchQuery) {
        // Gửi tin nhắn AI trước
        let messages = buildMessages(state.history, prompt);
        try {
          const ctx = await buildUserContext(api, uid, threadId);
          messages = injectUserContext(messages, ctx);
        } catch {}
        const ctx = await buildUserContext(api, uid, threadId).catch(() => '');
        const sys = buildSystemPromptWithUser(ctx);
        const reply = await chatGemini(messages, sys);
        
        // Lưu datachat
        const timestamp = getFormattedTime();
        let userName = String(uid);
        try {
          userName = await getDisplayName(api, uid);
        } catch {}
        await saveDataChat(userName, uid, prompt, reply, timestamp);
        
        // Cập nhật lịch sử
        state.history.push({ role: "user", content: prompt });
        state.history.push({ role: "assistant", content: reply });
        state.updatedAt = Date.now();
        convByThread.set(String(threadId), state);
        
        // Gửi tin nhắn AI (ưu tiên chèn tag inline nếu có)
        const inlineMsgMusic = await buildInlineTagMessage(api, threadId, reply, uid);
        let sentMessage;
        
        try {
          if (inlineMsgMusic) {
            sentMessage = await api.sendMessage(inlineMsgMusic, threadId);
          } else {
            sentMessage = await api.sendMessage(reply, threadId);
          }
          
          // Kiểm tra sentMessage có hợp lệ không
          if (sentMessage && sentMessage.messageID) {
            // Đăng ký reply handler
            global.client.handleReply.push({
              name: "su",
              messageID: sentMessage.messageID,
              author: uid,
              type: "continue_chat",
              threadId: threadId
            });
          } else {
            console.log(`⚠️ Không thể lấy messageID từ sentMessage (nhạc):`, sentMessage);
          }
        } catch (error) {
          console.error('Lỗi khi gửi tin nhắn (nhạc):', error);
          // Thử gửi lại với nội dung đơn giản
          try {
            sentMessage = await api.sendMessage(reply, threadId);
            if (sentMessage && sentMessage.messageID) {
              global.client.handleReply.push({
                name: "su",
                messageID: sentMessage.messageID,
                author: uid,
                type: "continue_chat",
                threadId: threadId
              });
            }
          } catch (retryError) {
            console.error('Lỗi khi thử gửi lại tin nhắn (nhạc):', retryError);
          }
        }

        // Nếu đã chèn mentions inline thì thực hiện tag nhiều lần nếu cần
        if (inlineMsgMusic && inlineMsgMusic._tagInfo && inlineMsgMusic._tagInfo.tagCount > 1) {
          const tagInfo = inlineMsgMusic._tagInfo;
          console.log(`🏷️ Thực hiện tag ${tagInfo.tagCount} lần cho ${tagInfo.targetUser.name} (nhạc)`);
          
          // Thực hiện tag nhiều lần với delay
          for (let i = 1; i < tagInfo.tagCount; i++) {
            setTimeout(async () => {
              try {
                const tagMessage = `@${tagInfo.targetUser.name} (lần ${i + 1})`;
                await api.sendMessage(tagMessage, threadId);
                console.log(`🏷️ Đã tag lần ${i + 1} cho ${tagInfo.targetUser.name} (nhạc)`);
              } catch (error) {
                console.error(`Lỗi khi tag lần ${i + 1} (nhạc):`, error);
              }
            }, (i + 1) * 1000); // Delay tăng dần: 2s, 3s, 4s...
          }
        } else if (!inlineMsgMusic) {
          // Nếu không có inline tag thì xử lý tag thông thường
          setTimeout(async () => {
            try {
              const tagProcessed = await processGeminiTagResponse(api, threadId, reply, uid);
              if (tagProcessed) {
                console.log(`🏷️ Đã xử lý tag từ Gemini response (nhạc) thành công`);
              }
            } catch (error) {
              console.error('Lỗi khi xử lý tag từ Gemini response (nhạc):', error);
            }
          }, 2000);
        }

        // Xử lý lịch hẹn từ Gemini response (nhạc)
        setTimeout(async () => {
          try {
            const scheduleProcessed = await processScheduleFromGemini(api, threadId, reply, uid);
            if (scheduleProcessed) {
              console.log(`📅 Đã xử lý lịch hẹn từ Gemini response (nhạc) thành công`);
            }
          } catch (error) {
            console.error('Lỗi khi xử lý lịch hẹn từ Gemini response (nhạc):', error);
          }
        }, 2500);
        
        // Xử lý tính năng chửi từ Gemini response (nhạc)
        setTimeout(async () => {
          try {
            const curseProcessed = await processCurseFromGemini(api, threadId, reply, uid);
            if (curseProcessed) {
              console.log(`😈 Đã xử lý tính năng chửi từ Gemini response (nhạc) thành công`);
            }
          } catch (error) {
            console.error('Lỗi khi xử lý tính năng chửi từ Gemini response (nhạc):', error);
          }
        }, 3000);
        
        // Bỏ xử lý media tự động (video anime/gái/cos)
        
        // Tự động tải nhạc sau khi gửi tin nhắn AI
        setTimeout(async () => {
          try {
            const musicResult = await searchAndDownloadMusic(api, threadId, searchQuery, uid);
            if (!musicResult.success) {
              await api.sendMessage(musicResult.message, threadId);
            }
          } catch (musicError) {
            console.error('Lỗi khi tải nhạc:', musicError);
            await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi tải nhạc 😢", threadId);
          }
        }, 1000);
        
        return { clear: false };
      } else {
        // Nếu không có từ khóa tìm kiếm cụ thể: suy diễn chủ đề và tìm bài hot trend
        try {
          const topicMap = [
            { kw: [/buon|buồn|sad/i], q: 'nhạc buồn hot trend' },
            { kw: [/remix|mix/i], q: 'nhạc remix hot trend' },
            { kw: [/love|tinh|tình/i], q: 'nhạc tình yêu hot trend' },
            { kw: [/vui|dance|sôi động|soi dong/i], q: 'nhạc dance hot trend' },
            { kw: [/gen\s*z|genz|tiktok/i], q: 'nhạc gen z tiktok hot trend' }
          ];
          let inferred = 'nhạc hot trend 2025';
          for (const t of topicMap) {
            if (t.kw.some(re => re.test(normalizeVN(prompt)))) { inferred = t.q; break; }
          }
          setTimeout(async () => {
            try {
              const musicResult = await searchAndDownloadMusic(api, threadId, inferred, uid);
              if (!musicResult.success) {
                await api.sendMessage(musicResult.message, threadId);
              }
            } catch (musicError) {
              await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi tải nhạc 😢", threadId);
            }
          }, 800);
        } catch {}
      }
      

    } catch (error) {
      console.error('Lỗi khi xử lý nhạc:', error);
      // Tiếp tục xử lý bình thường nếu có lỗi
    }
  }

  // Xử lý ý định đổi chủ đề (theme)
  if (themeIntent) {
    console.log(`🎨 Phát hiện ý định đổi chủ đề từ prompt: "${prompt}"`);
    console.log(`🎨 THEME_MAP keys:`, Object.keys(THEME_MAP));
    console.log(`🎨 themeIntent = ${themeIntent}`);
    try {
      // Trích xuất tên theme từ prompt - đơn giản hóa
      console.log(`🔍 Bắt đầu trích xuất tên chủ đề từ: "${prompt}"`);
      
      let themeId = null;
      let randomChosen = true;
      
      // Cách 1: Tìm trực tiếp tên chủ đề trong prompt
      for (const name of Object.keys(THEME_MAP)) {
        if (prompt.toLowerCase().includes(name.toLowerCase())) {
          themeId = THEME_MAP[name];
          console.log(`🔍 Tìm thấy trực tiếp: "${name}" -> ${themeId}`);
          break;
        }
      }
      
      // Cách 2: Nếu không có, thử trích xuất qua extractThemeName
      if (!themeId) {
        const rawName = extractThemeName(prompt);
        if (rawName) {
          themeId = findThemeIdByName(rawName);
          console.log(`🔍 Trích xuất qua extractThemeName: "${rawName}" -> ${themeId}`);
        }
      }
      
      // Cách 3: Fallback cuối cùng - tìm theo từng từ
      if (!themeId) {
        const words = prompt.toLowerCase().split(/\s+/);
        for (const word of words) {
          if (word.length > 2) {
            for (const name of Object.keys(THEME_MAP)) {
              if (name.toLowerCase().includes(word) || word.includes(name.toLowerCase())) {
                themeId = THEME_MAP[name];
                console.log(`🔍 Fallback từng từ: "${word}" khớp "${name}" -> ${themeId}`);
                break;
              }
            }
            if (themeId) break;
          }
        }
      }
      
      // Cách 4: Fallback cuối cùng - nếu vẫn không có, thử tìm bất kỳ từ nào
      if (!themeId) {
        console.log(`🔍 Không tìm thấy chủ đề, thử fallback cuối cùng...`);
        // Tìm từ có độ dài dài nhất trong prompt
        const words = prompt.toLowerCase().split(/\s+/).filter(w => w.length > 1);
        let bestMatch = null;
        let bestScore = 0;
        
        for (const word of words) {
          for (const name of Object.keys(THEME_MAP)) {
            const normName = normalizeVN(name);
            const normWord = normalizeVN(word);
            if (normName.includes(normWord) || normWord.includes(normName)) {
              const score = Math.min(normName.length, normWord.length);
              if (score > bestScore) {
                bestScore = score;
                bestMatch = name;
              }
            }
          }
        }
        
        if (bestMatch) {
          themeId = THEME_MAP[bestMatch];
          console.log(`🔍 Fallback cuối cùng: "${bestMatch}" -> ${themeId}`);
        }
      }
      
      // Cách 5: Nếu vẫn không có, chọn ngẫu nhiên 1 chủ đề
      if (!themeId) {
        const keys = Object.keys(THEME_MAP);
        if (keys.length > 0) {
          const randomKey = keys[Math.floor(Math.random() * keys.length)];
          themeId = THEME_MAP[randomKey];
          randomChosen = true;
          console.log(`🎲 Không tìm thấy chủ đề cụ thể, chọn ngẫu nhiên: "${randomKey}" -> ${themeId}`);
        }
      }
      
      console.log(`🎨 ThemeId cuối cùng: ${themeId}`);

      let messages = buildMessages(state.history, prompt);
      try {
        const ctx = await buildUserContext(api, uid, threadId);
        messages = injectUserContext(messages, ctx);
      } catch {}
      const ctx = await buildUserContext(api, uid, threadId).catch(() => '');
      const sys = buildSystemPromptWithUser(ctx);
      const reply = await chatGemini(messages, sys);

      // Lưu datachat
      const timestamp = getFormattedTime();
      let userName = String(uid);
      try { userName = await getDisplayName(api, uid); } catch {}
      await saveDataChat(userName, uid, prompt, reply, timestamp);

      // Cập nhật lịch sử và gửi trước câu trả lời
      state.history.push({ role: "user", content: prompt });
      state.history.push({ role: "assistant", content: reply });
      state.updatedAt = Date.now();
      convByThread.set(String(threadId), state);

      // Gửi tin nhắn AI (ưu tiên chèn tag inline nếu có)
      const inlineMsgTheme = await buildInlineTagMessage(api, threadId, reply, uid);
      const preparedTheme = prepareApiMessage(inlineMsgTheme);
      let sentMessage;
      
      try {
        if (preparedTheme && preparedTheme.payload) {
          sentMessage = await api.sendMessage(preparedTheme.payload, threadId);
        } else {
          sentMessage = await api.sendMessage(reply, threadId);
        }
        
        // Kiểm tra sentMessage có hợp lệ không
        if (sentMessage && sentMessage.messageID) {
          // Đăng ký reply handler
          global.client.handleReply.push({
            name: "su",
            messageID: sentMessage.messageID,
            author: uid,
            type: "continue_chat",
            threadId: threadId
          });
        } else {
          console.log(`⚠️ Không thể lấy messageID từ sentMessage (theme):`, sentMessage);
        }
      } catch (error) {
        console.error('Lỗi khi gửi tin nhắn (theme):', error);
        // Thử gửi lại với nội dung đơn giản
        try {
          sentMessage = await api.sendMessage(reply, threadId);
          if (sentMessage && sentMessage.messageID) {
            global.client.handleReply.push({
              name: "su",
              messageID: sentMessage.messageID,
              author: uid,
              type: "continue_chat",
              threadId: threadId
            });
          }
        } catch (retryError) {
          console.error('Lỗi khi thử gửi lại tin nhắn (theme):', retryError);
        }
      }

      // Nếu đã chèn mentions inline thì thực hiện tag nhiều lần nếu cần
      if (preparedTheme && preparedTheme.tagInfo && preparedTheme.tagInfo.tagCount > 1) {
        const { tagInfo } = preparedTheme;
        console.log(`🏷️ Thực hiện tag ${tagInfo.tagCount} lần cho ${tagInfo.targetUser.name} (theme)`);
        await sendRepeatTags(api, threadId, tagInfo.targetUser.name, tagInfo.targetUser.uid, tagInfo.tagCount, 'theme');
      } else if (!inlineMsgTheme) {
        // Nếu không có inline tag thì xử lý tag thông thường
        setTimeout(async () => {
          try {
            const tagProcessed = await processGeminiTagResponse(api, threadId, reply, uid);
            if (tagProcessed) {
              console.log(`🏷️ Đã xử lý tag từ Gemini response (theme) thành công`);
            }
          } catch (error) {
            console.error('Lỗi khi xử lý tag từ Gemini response (theme):', error);
          }
        }, 2000);
      }

      // Xử lý lịch hẹn từ Gemini response (theme)
      setTimeout(async () => {
        try {
          const scheduleProcessed = await processScheduleFromGemini(api, threadId, reply, uid);
          if (scheduleProcessed) {
            console.log(`📅 Đã xử lý lịch hẹn từ Gemini response (theme) thành công`);
          }
        } catch (error) {
          console.error('Lỗi khi xử lý lịch hẹn từ Gemini response (theme):', error);
        }
      }, 2500);
      
      // Xử lý tính năng chửi từ Gemini response (theme)
      setTimeout(async () => {
        try {
          const curseProcessed = await processCurseFromGemini(api, threadId, reply, uid);
          if (curseProcessed) {
            console.log(`😈 Đã xử lý tính năng chửi từ Gemini response (theme) thành công`);
          }
        } catch (error) {
          console.error('Lỗi khi xử lý tính năng chửi từ Gemini response (theme):', error);
        }
      }, 3000);
      
      // Bỏ xử lý media tự động (video anime/gái/cos)

      // Thực hiện đổi chủ đề ngay lập tức - sử dụng logic từ settheme.js
      try {
        console.log(`🎨 Bắt đầu thực hiện đổi chủ đề với themeId: ${themeId}`);
        if (!themeId) {
          console.log(`❌ Không có themeId hợp lệ`);
          await api.sendMessage("❌ Chủ đề không hợp lệ. Các chủ đề có sẵn: " + Object.keys(THEME_MAP).join(', '), threadId);
        } else {
          // Tìm tên chủ đề từ themeId
          const themeNameKey = Object.keys(THEME_MAP).find(k => THEME_MAP[k] === themeId);
          console.log(`🎨 Gọi API đổi chủ đề: ${themeId} -> "${themeNameKey}"`);
          
          // Gửi thông báo trước khi đổi
          const preMsg = randomChosen
            ? `🎨 Bạn chưa yêu cầu cụ thể, Su chọn ngẫu nhiên chủ đề "${themeNameKey}" nhé...`
            : `🎨 Đang đổi chủ đề sang "${themeNameKey}"...`;
          await api.sendMessage(preMsg, threadId);
          
          // Sử dụng logic trực tiếp từ settheme.js
          api.changeThreadColor(themeId, threadId, (err) => {
            if (err) {
              console.log(`❌ Lỗi khi đổi chủ đề:`, err);
              const detail = (err && err[0]) ? (err[0].description || err[0].message || '') : (err.message || '');
              const humanMsg = detail ? `Không thể đổi chủ đề: ${detail}` : 'Không thể đổi chủ đề do Facebook từ chối yêu cầu.';
              api.sendMessage(humanMsg, threadId);
            } else {
              console.log(`✅ Đổi chủ đề thành công: ${themeId} -> "${themeNameKey}"`);
              api.sendMessage(`Đã thay đổi chủ đề thành "${themeNameKey}"`, threadId);
            }
          });
        }
      } catch (e) {
        console.log(`❌ Exception khi đổi chủ đề:`, e);
        const msg = e?.message ? `Không thể đổi chủ đề: ${e.message}` : 'Không thể đổi chủ đề do lỗi không xác định.';
        await api.sendMessage(msg, threadId);
      }

      return { clear: false };
    } catch (error) {
      console.error('Lỗi khi xử lý đổi chủ đề:', error);
      // tiếp tục flow bình thường nếu lỗi
    }
  }

  // Xử lý ý định xem thông tin nhóm (ThreadInfo)
  if (threadInfoIntent) {
    try {
      console.log(`📊 Phát hiện ý định xem thông tin nhóm từ prompt: "${prompt}"`);
      
      // Lấy thông tin nhóm trước để vừa gửi AI vừa gộp 1 tin nhắn
      const threadData = await getThreadInfo(api, threadId);
      if (!threadData.success) {
        await api.sendMessage(`❌ Không thể lấy thông tin nhóm: ${threadData.error}`, threadId);
        return { clear: false };
      }

      const { threadInfo, memberList, stats } = threadData;

      // Tạo context cho Gemini hiểu về thread hiện tại
      const ctxAdmins = memberList.filter(m => m.isAdmin).map(a => a.name).slice(0, 10).join(', ');
      const ctxText = `Context/THREAD_INFO: name="${threadInfo.threadName || 'Không tên'}", id=${threadId}, total=${stats.total}, admins=${stats.admins}, botAdmins=${stats.botAdmins}, normal=${stats.normalMembers}, sampleAdmins=[${ctxAdmins}]`;

      // Gọi AI với context
      let messages = buildMessages(state.history, prompt);
      try {
        const ctx = await buildUserContext(api, uid, threadId);
        messages = injectUserContext(messages, ctx);
      } catch {}
      messages.push({ role: "user", content: ctxText });
      const ctx = await buildUserContext(api, uid, threadId).catch(() => '');
      const sys = buildSystemPromptWithUser(ctx);
      const reply = await chatGemini(messages, sys);

      // Lưu datachat
      const timestamp = getFormattedTime();
      let userName = String(uid);
      try { userName = await getDisplayName(api, uid); } catch {}
      await saveDataChat(userName, uid, `${prompt}\n\n${ctxText}`, reply, timestamp);

      // Cập nhật lịch sử
      state.history.push({ role: "user", content: prompt });
      state.history.push({ role: "assistant", content: reply });
      state.updatedAt = Date.now();
      convByThread.set(String(threadId), state);

      // Soạn 1 tin nhắn gộp: AI + tổng quan + admin + member (giới hạn)
      const adminList = memberList.filter(m => m.isAdmin);
      const botAdminList = memberList.filter(m => m.isBotAdmin || m.isBotNDH);
      const normalMembers = memberList.filter(m => !m.isAdmin && !m.isBotAdmin && !m.isBotNDH);
      const limit = Math.min(20, normalMembers.length);

      let infoText = `📊 THÔNG TIN NHÓM\n\n` +
        `🏷️ Tên nhóm: ${threadInfo.threadName || 'Không có tên'}\n` +
        `🆔 ID nhóm: ${threadId}\n` +
        `👥 Tổng thành viên: ${stats.total}\n` +
        `👑 Admin nhóm: ${stats.admins}\n` +
        `🤖 Admin/NDH bot: ${stats.botAdmins}\n` +
        `👤 Thành viên thường: ${stats.normalMembers}\n` +
        `⏰ Thời gian: ${getFormattedTime()}\n`;

      if (adminList.length > 0) {
        infoText += `\n👑 DANH SÁCH ADMIN (${adminList.length}):\n`;
        adminList.forEach((a, i) => { infoText += `${i + 1}. ${a.name} (${a.uid})\n`; });
      }
      if (botAdminList.length > 0) {
        infoText += `\n🤖 DANH SÁCH ADMIN/NDH BOT (${botAdminList.length}):\n`;
        botAdminList.forEach((b, i) => { infoText += `${i + 1}. ${b.name} (${b.uid})\n`; });
      }
      if (normalMembers.length > 0) {
        infoText += `\n👤 DANH SÁCH THÀNH VIÊN (${limit}/${stats.normalMembers}):\n`;
        normalMembers.slice(0, limit).forEach((m, i) => { infoText += `${i + 1}. ${m.name} (${m.uid})\n`; });
        if (normalMembers.length > limit) infoText += `\n... và ${normalMembers.length - limit} thành viên khác`;
      }

      // Cố gắng chèn tag inline vào phần trả lời AI nếu có
      const inlineMsgThreadInfo = await buildInlineTagMessage(api, threadId, reply, uid);
      let preparedThreadInfo = null;
      let payloadToSend = null;
      if (inlineMsgThreadInfo) {
        inlineMsgThreadInfo.body = `${inlineMsgThreadInfo.body}\n\n${infoText}`;
        preparedThreadInfo = prepareApiMessage(inlineMsgThreadInfo);
        payloadToSend = preparedThreadInfo.payload;
      } else {
        payloadToSend = { body: `${reply}\n\n${infoText}` };
      }

      const sentMessage = await api.sendMessage(payloadToSend, threadId);

      if (sentMessage && sentMessage.messageID) {
        global.client.handleReply.push({
          name: "su",
          messageID: sentMessage.messageID,
          author: uid,
          type: "continue_chat",
          threadId: threadId
        });
      }

      // Tag lặp nếu có yêu cầu
      if (preparedThreadInfo && preparedThreadInfo.tagInfo && preparedThreadInfo.tagInfo.tagCount > 1) {
        const { tagInfo } = preparedThreadInfo;
        console.log(`🏷️ Thực hiện tag ${tagInfo.tagCount} lần cho ${tagInfo.targetUser.name} (threadInfo)`);
        await sendRepeatTags(api, threadId, tagInfo.targetUser.name, tagInfo.targetUser.uid, tagInfo.tagCount, 'threadInfo');
      }

      // Xử lý lịch hẹn từ Gemini response (threadInfo)
      setTimeout(async () => {
        try {
          const scheduleProcessed = await processScheduleFromGemini(api, threadId, reply, uid);
          if (scheduleProcessed) {
            console.log(`📅 Đã xử lý lịch hẹn từ Gemini response (threadInfo) thành công`);
          }
        } catch (error) {
          console.error('Lỗi khi xử lý lịch hẹn từ Gemini response (threadInfo):', error);
        }
      }, 2500);
      
      // Xử lý tính năng chửi từ Gemini response (threadInfo)
      setTimeout(async () => {
        try {
          const curseProcessed = await processCurseFromGemini(api, threadId, reply, uid);
          if (curseProcessed) {
            console.log(`😈 Đã xử lý tính năng chửi từ Gemini response (threadInfo) thành công`);
          }
        } catch (error) {
          console.error('Lỗi khi xử lý tính năng chửi từ Gemini response (threadInfo):', error);
        }
      }, 3000);
      
      // Bỏ xử lý media tự động (video anime/gái/cos)

      return { clear: false };
    } catch (error) {
      console.error('Lỗi khi xử lý thông tin nhóm:', error);
      // tiếp tục flow bình thường nếu lỗi
    }
  }

  // Xử lý ý định xem danh sách lịch hẹn
  if (scheduleListIntent) {
    try {
      console.log(`📋 Phát hiện ý định xem danh sách lịch hẹn từ prompt: "${prompt}"`);
      
      // Gửi tin nhắn AI trước
      let messages = buildMessages(state.history, prompt);
      try {
        const ctx = await buildUserContext(api, uid, threadId);
        messages = injectUserContext(messages, ctx);
      } catch {}
      const ctx = await buildUserContext(api, uid, threadId).catch(() => '');
      const sys = buildSystemPromptWithUser(ctx);
      const reply = await chatGemini(messages, sys);
      
      // Lưu datachat
      const timestamp = getFormattedTime();
      let userName = String(uid);
      try { userName = await getDisplayName(api, uid); } catch {}
      await saveDataChat(userName, uid, prompt, reply, timestamp);
      
      // Cập nhật lịch sử
      state.history.push({ role: "user", content: prompt });
      state.history.push({ role: "assistant", content: reply });
      state.updatedAt = Date.now();
      convByThread.set(String(threadId), state);
      
      // Gửi tin nhắn AI (ưu tiên chèn tag inline nếu có)
      const inlineMsgScheduleList = await buildInlineTagMessage(api, threadId, reply, uid);
      const preparedScheduleList = prepareApiMessage(inlineMsgScheduleList);
      let sentMessage;
      
      try {
        if (preparedScheduleList && preparedScheduleList.payload) {
          sentMessage = await api.sendMessage(preparedScheduleList.payload, threadId);
        } else {
          sentMessage = await api.sendMessage(reply, threadId);
        }
        
        // Kiểm tra sentMessage có hợp lệ không
        if (sentMessage && sentMessage.messageID) {
          // Đăng ký reply handler
          global.client.handleReply.push({
            name: "su",
            messageID: sentMessage.messageID,
            author: uid,
            type: "continue_chat",
            threadId: threadId
          });
        } else {
          console.log(`⚠️ Không thể lấy messageID từ sentMessage (scheduleList):`, sentMessage);
        }
      } catch (error) {
        console.error('Lỗi khi gửi tin nhắn (scheduleList):', error);
        // Thử gửi lại với nội dung đơn giản
        try {
          sentMessage = await api.sendMessage(reply, threadId);
          if (sentMessage && sentMessage.messageID) {
            global.client.handleReply.push({
              name: "su",
              messageID: sentMessage.messageID,
              author: uid,
              type: "continue_chat",
              threadId: threadId
            });
          }
        } catch (retryError) {
          console.error('Lỗi khi thử gửi lại tin nhắn (scheduleList):', retryError);
        }
      }

      // Nếu đã chèn mentions inline thì thực hiện tag nhiều lần nếu cần
      if (preparedScheduleList && preparedScheduleList.tagInfo && preparedScheduleList.tagInfo.tagCount > 1) {
        const { tagInfo } = preparedScheduleList;
        console.log(`🏷️ Thực hiện tag ${tagInfo.tagCount} lần cho ${tagInfo.targetUser.name} (scheduleList)`);
        await sendRepeatTags(api, threadId, tagInfo.targetUser.name, tagInfo.targetUser.uid, tagInfo.tagCount, 'scheduleList');
      } else if (!inlineMsgScheduleList) {
        // Nếu không có inline tag thì xử lý tag thông thường
        setTimeout(async () => {
          try {
            const tagProcessed = await processGeminiTagResponse(api, threadId, reply, uid);
            if (tagProcessed) {
              console.log(`🏷️ Đã xử lý tag từ Gemini response (scheduleList) thành công`);
            }
          } catch (error) {
            console.error('Lỗi khi xử lý tag từ Gemini response (scheduleList):', error);
          }
        }, 2000);
      }

      // Xử lý lịch hẹn từ Gemini response (scheduleList)
      setTimeout(async () => {
        try {
          const scheduleProcessed = await processScheduleFromGemini(api, threadId, reply, uid);
          if (scheduleProcessed) {
            console.log(`📅 Đã xử lý lịch hẹn từ Gemini response (scheduleList) thành công`);
          }
        } catch (error) {
            console.error('Lỗi khi xử lý lịch hẹn từ Gemini response (scheduleList):', error);
        }
      }, 2500);
      
      // Xử lý tính năng chửi từ Gemini response (scheduleList)
      setTimeout(async () => {
        try {
          const curseProcessed = await processCurseFromGemini(api, threadId, reply, uid);
          if (curseProcessed) {
            console.log(`😈 Đã xử lý tính năng chửi từ Gemini response (scheduleList) thành công`);
          }
        } catch (error) {
          console.error('Lỗi khi xử lý tính năng chửi từ Gemini response (scheduleList):', error);
        }
      }, 3000);
      
      // Bỏ xử lý media tự động (video anime/gái/cos)
      
      // Hiển thị danh sách lịch hẹn sau khi gửi tin nhắn AI
      setTimeout(async () => {
        try {
          const listResult = await showScheduleList(api, threadId, uid);
          if (listResult) {
            console.log(`📋 Đã hiển thị danh sách lịch hẹn thành công`);
          }
        } catch (scheduleError) {
          console.error('Lỗi khi hiển thị danh sách lịch hẹn:', scheduleError);
          await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi hiển thị danh sách lịch hẹn 😢", threadId);
        }
      }, 1000);
      
      return { clear: false };
    } catch (error) {
      console.error('Lỗi khi xử lý xem danh sách lịch hẹn:', error);
      // tiếp tục flow bình thường nếu lỗi
    }
  }

  let userName = String(uid);
  try {
    userName = await getDisplayName(api, uid);
  } catch {}

  let messages = buildMessages(state.history, prompt);
  try {
    const ctx = await buildUserContext(api, uid, threadId);
    messages = injectUserContext(messages, ctx);
  } catch {}
  const ctx = await buildUserContext(api, uid, threadId).catch(() => '');
  const sys = buildSystemPromptWithUser(ctx);
  const reply = await chatGemini(messages, sys);
  
  // Lưu datachat vào file JSON
  const timestamp = getFormattedTime();
  await saveDataChat(userName, uid, prompt, reply, timestamp);
  
  state.history.push({ role: "user", content: prompt });
  state.history.push({ role: "assistant", content: reply });
  state.updatedAt = Date.now();
  convByThread.set(String(threadId), state);

  // Gửi tin nhắn duy nhất từ AI (ưu tiên chèn tag inline nếu có)
  const inlineMsg = await buildInlineTagMessage(api, threadId, reply, uid);
  const prepared = prepareApiMessage(inlineMsg);
  let sentMessage;
  
  try {
    if (prepared && prepared.payload) {
      console.log(`🔍 Gửi inlineMsg với mentions:`, prepared.payload.mentions);
      console.log(`🔍 InlineMsg body: "${prepared.payload.body}"`);
      sentMessage = await api.sendMessage(prepared.payload, threadId);
    } else {
      sentMessage = await api.sendMessage(reply, threadId);
    }
    
    // Kiểm tra sentMessage có hợp lệ không
    if (sentMessage && sentMessage.messageID) {
      // Đăng ký reply handler để tiếp tục trò chuyện
      global.client.handleReply.push({
        name: "su",
        messageID: sentMessage.messageID,
        author: uid,
        type: "continue_chat",
        threadId: threadId
      });
    } else {
      console.log(`⚠️ Không thể lấy messageID từ sentMessage:`, sentMessage);
    }
  } catch (error) {
    console.error('Lỗi khi gửi tin nhắn:', error);
    // Thử gửi lại với nội dung đơn giản
    try {
      sentMessage = await api.sendMessage(reply, threadId);
      if (sentMessage && sentMessage.messageID) {
        global.client.handleReply.push({
          name: "su",
          messageID: sentMessage.messageID,
          author: uid,
          type: "continue_chat",
          threadId: threadId
        });
      }
    } catch (retryError) {
      console.error('Lỗi khi thử gửi lại tin nhắn:', retryError);
    }
  }

  // Nếu đã chèn mentions inline thì thực hiện tag nhiều lần nếu cần
  if (prepared && prepared.tagInfo && prepared.tagInfo.tagCount > 1) {
    const { tagInfo } = prepared;
    console.log(`🏷️ Thực hiện tag ${tagInfo.tagCount} lần cho ${tagInfo.targetUser.name}`);
    await sendRepeatTags(api, threadId, tagInfo.targetUser.name, tagInfo.targetUser.uid, tagInfo.tagCount);
  } else if (!inlineMsg) {
    // Nếu không có inline tag thì xử lý tag thông thường
    setTimeout(async () => {
      try {
        const tagProcessed = await processGeminiTagResponse(api, threadId, reply, uid);
        if (tagProcessed) {
          console.log(`🏷️ Đã xử lý tag từ Gemini response thành công`);
        }
      } catch (error) {
        console.error('Lỗi khi xử lý tag từ Gemini response:', error);
      }
    }, 2000);
  }

  // Xử lý lịch hẹn từ Gemini response (nếu có)
  setTimeout(async () => {
    try {
      const scheduleProcessed = await processScheduleFromGemini(api, threadId, reply, uid);
      if (scheduleProcessed) {
        console.log(`📅 Đã xử lý lịch hẹn từ Gemini response thành công`);
      }
    } catch (error) {
      console.error('Lỗi khi xử lý lịch hẹn từ Gemini response:', error);
    }
  }, 2500);
  
  // Xử lý tính năng chửi từ Gemini response (nếu có)
  setTimeout(async () => {
    try {
      const curseProcessed = await processCurseFromGemini(api, threadId, reply, uid);
      if (curseProcessed) {
        console.log(`😈 Đã xử lý tính năng chửi từ Gemini response thành công`);
      }
    } catch (error) {
      console.error('Lỗi khi xử lý tính năng chửi từ Gemini response:', error);
    }
  }, 3000);
  
  // Bỏ xử lý media tự động (video anime/gái/cos)

  return { clear: false };
}

module.exports.handleReply = async function({ api, event, handleReply }) {
  const { threadID: threadId, senderID: uid, body: prompt } = event;
  
  // Chỉ xử lý reply từ người đã gửi tin nhắn gốc
  if (handleReply.author !== uid) return;
  
  // Chỉ xử lý reply loại "continue_chat"
  if (handleReply.type !== "continue_chat") return;
  
  if (!prompt || !prompt.trim()) {
    return api.sendMessage("Su cần nội dung để trò chuyện với bạn nè~", threadId);
  }

  // Kiểm tra xem tin nhắn có phải là lệnh không để tránh trùng lặp
  const prefix = global.config.PREFIX || '.';
  const trimmedPrompt = prompt.trim();
  
  // Nếu tin nhắn bắt đầu bằng prefix hoặc có thể là lệnh, không xử lý ở đây
  if (trimmedPrompt.startsWith(prefix)) {
    console.log(`🚫 Reply có prefix, để handleCommand xử lý: "${trimmedPrompt}"`);
    return;
  }
  
  // Kiểm tra xem có phải là lệnh "su" không
  if (trimmedPrompt.toLowerCase() === 'su' || trimmedPrompt.toLowerCase().startsWith('su ')) {
    console.log(`🚫 Reply có thể là lệnh su, để handleCommand xử lý: "${trimmedPrompt}"`);
    return;
  }
  
  // Kiểm tra xem tin nhắn có chứa từ "su" không để tránh trùng lặp với handleCommand
  if (trimmedPrompt.toLowerCase().includes('su')) {
    console.log(`🚫 Reply có chứa từ "su", để handleCommand xử lý: "${trimmedPrompt}"`);
    return;
  }

  try {
    console.log(`💬 Reply chat với Su: "${trimmedPrompt}" từ user ${uid}`);
    
    // Gọi trực tiếp askSuAndReply để tránh trùng lặp
    const message = { mentions: event.mentions || [] };
    const result = await askSuAndReply({ 
      api, 
      threadId, 
      threadType: 'group', 
      prompt: trimmedPrompt, 
      uid, 
      message 
    });
    
    // Không cần gửi tin nhắn gì thêm vì askSuAndReply đã gửi rồi
    return result;
  } catch (error) {
    console.error('Su AI Reply Error:', error);
    // Chỉ gửi tin nhắn lỗi khi thực sự cần thiết
    await api.sendMessage("Su xin lỗi, có lỗi xảy ra rồi 😢", threadId);
  }
};

module.exports.run = async function({ api, event, args }) {
  const { threadID: threadId, messageID: messageID, senderID: uid, body: prompt, mentions } = event;
  
  if (!prompt || !prompt.trim()) {
    return api.sendMessage("Su cần nội dung để trò chuyện với bạn nè~", threadId);
  }

  try {
    const message = { mentions: mentions || [] };
    await askSuAndReply({ 
      api, 
      threadId, 
      threadType: 'group', 
      prompt: prompt.trim(), 
      uid, 
      message 
    });
  } catch (error) {
    console.error('Su AI Error:', error);
    await api.sendMessage("Su xin lỗi, có lỗi xảy ra rồi 😢", threadId);
  }
};

// Hàm kiểm tra và xử lý tag từ response của Gemini
async function processGeminiTagResponse(api, threadId, reply, uid) {
  try {
    // Kiểm tra xem response có chứa từ "stop" để ngưng tag
    const stopKeywords = /\b(stop|dừng|ngưng)\b/gi;
    if (stopKeywords.test(reply)) {
      console.log(`🛑 Phát hiện từ khóa stop trong response Gemini: "${reply}"`);
      await api.sendMessage("🛑 Đã ngưng tag cho bạn rồi! ✨", threadId);
      return true; // Đã xử lý stop thành công
    }
    
    // Kiểm tra xem response có chứa "các chủ đề" để hiển thị danh sách chủ đề
    const listThemeKeywords = /\b(các\s*chủ\s*đề|cac\s*chu\s*de|danh\s*sách\s*chủ\s*đề|danh\s*sach\s*chu\s*de)\b/gi;
    if (listThemeKeywords.test(reply)) {
      console.log(`🎨 Phát hiện yêu cầu hiển thị danh sách chủ đề trong response Gemini: "${reply}"`);
      await showThemeList(api, threadId);
      return true; // Đã xử lý các chủ đề thành công
    }
    
    // Kiểm tra xem response có chứa từ khóa tag không
    const tagKeywords = /\b(tag|gọi|gọi\s*đi|gọi\s*luôn|gọi\s*ngay|gọi\s*liền|dậy|dậy\s*đi|dậy\s*lên|dậy\s*luôn|dậy\s*ngay|dậy\s*liền|đánh\s*thức|đánh\s*thức\s*đi|đánh\s*thức\s*lên|đánh\s*thức\s*luôn|đánh\s*thức\s*ngay|đánh\s*thức\s*liền)\b/gi;
    
    // Debug: Kiểm tra từng từ khóa tag cụ thể
    console.log(`🔍 Debug tag keywords trong: "${reply}"`);
    console.log(`🔍 Test tag: ${/\btag\b/gi.test(reply)}`);
    console.log(`🔍 Test gọi: ${/\bgọi\b/gi.test(reply)}`);
    console.log(`🔍 Test dậy: ${/\bdậy\b/gi.test(reply)}`);
    console.log(`🔍 Test đánh thức: ${/\bđánh\s*thức\b/gi.test(reply)}`);
    
    if (!tagKeywords.test(reply)) {
      return false; // Không có từ khóa tag
    }

    console.log(`🏷️ Phát hiện từ khóa tag trong response Gemini: "${reply}"`);
    console.log(`⚠️ CẢNH BÁO: Gemini đang trả về yêu cầu tag không mong muốn!`);
    
    // Tùy chọn: Tắt tính năng tag tự động nếu cần
    if (global.config.DISABLE_AUTO_TAG === true) {
      console.log(`🚫 Tính năng tag tự động đã bị tắt trong config`);
      return false;
    }
    
    // Kiểm tra quyền tag - chỉ admin bot mới có thể tag
    const hasPermission = await hasTagPermission(api, uid);
    if (!hasPermission) {
      console.log(`❌ Người dùng ${uid} không có quyền tag - chỉ admin bot mới có thể tag`);
      return false; // Không có quyền tag
    }
    
    // Trích xuất tên người dùng từ response
    // Ưu tiên tìm tên trong dấu ngoặc kép trước
    let searchName = null;
    
    // Pattern 1: Tìm tên trong dấu ngoặc kép "tên"
    const quotedNamePattern = /"([^"]+)"/;
    const quotedMatch = reply.match(quotedNamePattern);
    if (quotedMatch && quotedMatch[1]) {
      searchName = quotedMatch[1].trim();
      console.log(`🏷️ Tìm thấy tên trong dấu ngoặc kép: "${searchName}"`);
    }
    
    // Pattern 2: Tìm tên trong dấu ngoặc đơn 'tên'
    if (!searchName) {
      const singleQuotedPattern = /'([^']+)'/;
      const singleMatch = reply.match(singleQuotedPattern);
      if (singleMatch && singleMatch[1]) {
        searchName = singleMatch[1].trim();
        console.log(`🏷️ Tìm thấy tên trong dấu ngoặc đơn: "${searchName}"`);
      }
    }
    
    // Pattern 3: Tìm các pattern có thể chứa tên người dùng (fallback)
    if (!searchName) {
      const namePatterns = [
        /(?:tag|gọi|gọi\s*đi|gọi\s*luôn|gọi\s*ngay|gọi\s*liền|dậy|dậy\s*đi|dậy\s*lên|dậy\s*luôn|dậy\s*ngay|dậy\s*liền|đánh\s*thức|đánh\s*thức\s*đi|đánh\s*thức\s*lên|đánh\s*thức\s*luôn|đánh\s*thức\s*ngay|đánh\s*thức\s*liền)\s+(?:cho|để|để\s*cho|cho\s*ai|ai|người\s*nào|tên\s*gì|gọi\s*ai|dậy\s*ai|đánh\s*thức\s*ai)?\s*([\p{L}0-9\s]+)/iu,
        /(?:tag|gọi|gọi\s*đi|gọi\s*luôn|gọi\s*ngay|gọi\s*liền|dậy|dậy\s*đi|dậy\s*lên|dậy\s*luôn|dậy\s*ngay|dậy\s*liền|đánh\s*thức|đánh\s*thức\s*đi|đánh\s*thức\s*lên|đánh\s*thức\s*luôn|đánh\s*thức\s*ngay|đánh\s*thức\s*liền)\s+([\p{L}0-9\s]+)/iu,
        /([\p{L}0-9\s]+)\s+(?:được\s*)?(?:tag|gọi|gọi\s*đi|gọi\s*luôn|gọi\s*ngay|gọi\s*liền|dậy|dậy\s*đi|dậy\s*lên|dậy\s*luôn|dậy\s*ngay|dậy\s*liền|đánh\s*thức|đánh\s*thức\s*đi|đánh\s*thức\s*lên|đánh\s*thức\s*luôn|đánh\s*thức\s*ngay|đánh\s*thức\s*liền)/iu
      ];

      for (const pattern of namePatterns) {
        const match = reply.match(pattern);
        if (match && match[1]) {
          searchName = match[1].trim();
          console.log(`🏷️ Tìm thấy tên qua pattern: "${searchName}"`);
          break;
        }
      }
    }

    // Pattern 4: Nếu không tìm thấy tên cụ thể, thử tìm từ khóa chung
    if (!searchName) {
      // Tìm các từ có thể là tên người (bỏ qua các từ khóa tag)
      const words = reply.split(/\s+/).filter(word => {
        const lowerWord = word.toLowerCase();
        return !tagKeywords.test(lowerWord) && 
               !['cho', 'để', 'để cho', 'cho ai', 'ai', 'người', 'nào', 'tên', 'gì', 'gọi', 'dậy', 'đánh', 'thức', 'luôn', 'ngay', 'liền', 'đi', 'lên'].includes(lowerWord) &&
               word.length > 1;
      });
      
      if (words.length > 0) {
        // Lấy từ đầu tiên có thể là tên
        searchName = words[0];
        console.log(`🏷️ Tìm thấy tên qua từ khóa chung: "${searchName}"`);
      }
    }

    if (!searchName) {
      console.log(`🏷️ Không tìm thấy tên người dùng trong response`);
      return false;
    }

    console.log(`🏷️ Tìm kiếm người dùng để tag: "${searchName}"`);
    
    // Tìm người dùng có tên gần giống nhất với logic thông minh
    const targetUser = await findBestMatchUserSmart(api, threadId, searchName);
    
    if (!targetUser) {
      console.log(`🏷️ Không tìm thấy người dùng nào có tên gần giống "${searchName}"`);
      return false;
    }

    console.log(`🏷️ Tìm thấy người dùng để tag: "${targetUser.name}" (${targetUser.uid})`);

    // Tạo tin nhắn tag với giọng điệu Gen Z hài hước
    const requesterName = await getDisplayName(api, uid);
    const tagMessages = [
      `${requesterName} gọi nè @${targetUser.name} ✨`,
      `Dậy đi @${targetUser.name} ơi! ${requesterName} đang tìm bạn kìa 🥺`,
      `@${targetUser.name} ơi! ${requesterName} gọi bạn đó, dậy mau đi 💫`,
      `Hey @${targetUser.name}! ${requesterName} đang tìm bạn nè, dậy đi thôi 🌟`,
      `@${targetUser.name} dậy đi! ${requesterName} có việc gì đó muốn nói với bạn 🎯`,
      `${requesterName} đang gọi @${targetUser.name} kìa! Dậy mau đi nào 🚀`,
      `@${targetUser.name} ơi! ${requesterName} gọi bạn đó, mau dậy đi 💥`,
      `Dậy đi @${targetUser.name}! ${requesterName} đang chờ bạn nè ⏰`
    ];
    
    const randomTagMessage = tagMessages[Math.floor(Math.random() * tagMessages.length)];
    
    // Gửi tin nhắn tag
    await api.sendMessage(randomTagMessage, threadId);
    
    // Gửi thông tin người được tag sau một chút
    setTimeout(async () => {
      try {
        await api.sendMessage(`🏷️ Đang lấy thông tin của @${targetUser.name}...`, threadId);
        
        const userInfo = await api.getUserInfo(targetUser.uid);
        const profile = userInfo?.[targetUser.uid] || {};
        
        const userInfoText = `📱 **Thông tin người dùng:**
👤 **Tên:** ${profile.name || 'Không có'}
🆔 **ID:** ${targetUser.uid}
📧 **Username:** ${profile.username || 'Không có'}
📱 **Display Name:** ${profile.displayName || 'Không có'}
⏰ **Thời gian:** ${getFormattedTime()}`;
        
        await api.sendMessage(userInfoText, threadId);
        console.log(`✅ Đã tag và gửi thông tin người dùng: "${targetUser.name}"`);
        
      } catch (e) {
        console.log(`❌ Lỗi khi gửi thông tin người dùng:`, e);
        await api.sendMessage("❌ Su xin lỗi, có lỗi xảy ra khi lấy thông tin người dùng 😢", threadId);
      }
    }, 1500);
    
    return true; // Đã xử lý tag thành công
    
  } catch (error) {
    console.error('Lỗi khi xử lý tag từ Gemini response:', error);
    return false;
  }
}

// Hàm tìm kiếm người dùng thông minh với logic nâng cao
async function findBestMatchUserSmart(api, threadId, searchName) {
  try {
    console.log(`🔍 Tìm kiếm thông minh người dùng: "${searchName}"`);
    
    // Lấy danh sách thành viên trong thread
    const threadInfo = await api.getThreadInfo(threadId);
    const participants = threadInfo.participantIDs || [];
    
    if (participants.length === 0) {
      console.log(`❌ Không có thành viên nào trong thread`);
      return null;
    }

    // Lấy thông tin tất cả thành viên
    const userInfos = await api.getUserInfo(participants);
    const searchNameLower = normalizeVN(searchName);
    
    console.log(`🔍 Tìm kiếm trong ${participants.length} thành viên với từ khóa: "${searchNameLower}"`);
    
    let bestMatch = null;
    let bestScore = 0;
    const candidates = [];

    // Duyệt qua tất cả thành viên
    for (const uid of participants) {
      try {
        const userInfo = userInfos[uid];
        if (!userInfo) continue;

        const names = [
          userInfo.name || '',
          userInfo.displayName || '',
          userInfo.zaloName || '',
          userInfo.username || ''
        ].filter(name => name && name.trim());

        for (const name of names) {
          const nameLower = normalizeVN(name);
          
          // Tính điểm cho từng tên
          let score = 0;
          let matchType = '';

          // 1. Khớp chính xác (điểm cao nhất)
          if (nameLower === searchNameLower) {
            score = 100;
            matchType = 'exact';
          }
          // 2. Tên chứa từ khóa tìm kiếm (ví dụ: "trần minh tình" chứa "tình")
          else if (nameLower.includes(searchNameLower)) {
            score = 80 + (searchNameLower.length / nameLower.length) * 20;
            matchType = 'contains';
          }
          // 3. Từ khóa tìm kiếm chứa tên (ví dụ: "tình" chứa trong "trần minh tình")
          else if (searchNameLower.includes(nameLower)) {
            score = 60 + (nameLower.length / searchNameLower.length) * 20;
            matchType = 'contained';
          }
          // 4. Khớp từng từ riêng lẻ
          else {
            const searchWords = searchNameLower.split(/\s+/);
            const nameWords = nameLower.split(/\s+/);
            
            let wordMatches = 0;
            for (const searchWord of searchWords) {
              for (const nameWord of nameWords) {
                if (nameWord.includes(searchWord) || searchWord.includes(nameWord)) {
                  wordMatches++;
                  break;
                }
              }
            }
            
            if (wordMatches > 0) {
              score = 40 + (wordMatches / Math.max(searchWords.length, nameWords.length)) * 20;
              matchType = 'partial';
            }
          }

          // 5. Khớp ký tự (fuzzy matching)
          if (score === 0) {
            const similarity = calculateStringSimilarity(searchNameLower, nameLower);
            if (similarity > 0.7) {
              score = similarity * 30;
              matchType = 'fuzzy';
            }
          }

          if (score > 0) {
            candidates.push({
              uid,
              name,
              score,
              matchType,
              originalName: userInfo.name || userInfo.displayName || String(uid)
            });
            
            console.log(`🔍 Candidate: "${name}" (${uid}) - Score: ${score.toFixed(2)} - Type: ${matchType}`);
          }
        }
      } catch (error) {
        console.log(`❌ Lỗi khi xử lý user ${uid}:`, error);
      }
    }

    // Sắp xếp theo điểm số giảm dần
    candidates.sort((a, b) => b.score - a.score);

    if (candidates.length > 0) {
      bestMatch = {
        uid: candidates[0].uid,
        name: candidates[0].originalName
      };
      console.log(`✅ Tìm thấy người dùng tốt nhất: "${bestMatch.name}" (${bestMatch.uid}) - Score: ${candidates[0].score.toFixed(2)}`);
      
      // Log top 3 kết quả
      console.log(`🔍 Top 3 kết quả:`);
      candidates.slice(0, 3).forEach((candidate, index) => {
        console.log(`  ${index + 1}. "${candidate.name}" (${candidate.uid}) - Score: ${candidate.score.toFixed(2)} - Type: ${candidate.matchType}`);
      });
    } else {
      console.log(`❌ Không tìm thấy người dùng nào phù hợp`);
    }

    return bestMatch;
  } catch (error) {
    console.error('Lỗi khi tìm kiếm người dùng thông minh:', error);
    return null;
  }
}

// Hàm tính độ tương đồng giữa 2 chuỗi (Levenshtein distance)
function calculateStringSimilarity(str1, str2) {
  const matrix = [];
  
  for (let i = 0; i <= str2.length; i++) {
    matrix[i] = [i];
  }
  
  for (let j = 0; j <= str1.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= str2.length; i++) {
    for (let j = 1; j <= str1.length; j++) {
      if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  const maxLength = Math.max(str1.length, str2.length);
  return maxLength === 0 ? 1 : (maxLength - matrix[str2.length][str1.length]) / maxLength;
}

// Hàm chuyển đổi thời gian
function convertHMS(sec) {
  sec = Number(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return `${h > 0 ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

// Hàm dọn dẹp file
function cleanup(filePath) {
  setTimeout(() => fs.unlink(filePath).catch(() => {}), 30000);
}

// Hàm parse thời lượng
function parseDuration(durationText) {
  if (!durationText) return 0;
  const parts = durationText.split(':').map(Number);
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  } else if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  return 0;
}

// Hàm tải nhạc và thông tin
async function downloadMusicAndInfo(url) {
  const timestart = Date.now();
  
  try {
    // Đảm bảo thư mục cache tồn tại
    ensureMusicCacheDir();
    
    
    // 1) Ưu tiên: ytdl-core-enhanced (nếu có)
    if (ytdl) {
      try {
        
        const basic = await ytdl.getBasicInfo(url);
        const id = basic?.videoDetails?.videoId || Date.now().toString();
        const title = basic?.videoDetails?.title || 'YouTube Audio';
        const author = basic?.videoDetails?.author?.name || 'YouTube Channel';
        const durationSec = Number(basic?.videoDetails?.lengthSeconds || 0);
        const viewCount = Number(basic?.videoDetails?.viewCount || 0);
        const thumbnail = (basic?.videoDetails?.thumbnails || [])[0]?.url || '';
        const outputPathYtdl = path.join(MUSIC_CACHE_DIR, `${id}.m4a`);
        
        const stream = ytdl(url, { quality: 'highestaudio', filter: 'audioonly' });
        await new Promise((resolve, reject) => {
          const file = fs.createWriteStream(outputPathYtdl);
          stream.pipe(file);
          stream.on('error', reject);
          file.on('finish', resolve);
          file.on('error', reject);
        });
        if (fs.existsSync(outputPathYtdl)) {
          const stats = fs.statSync(outputPathYtdl);
          if (stats.size > 26214400) {
            fs.unlinkSync(outputPathYtdl);
            throw new Error(`⚠️ Audio thực tế ${(stats.size/1048576).toFixed(2)}MB, vượt quá 25MB!`);
          }
          if (stats.size === 0) {
            fs.unlinkSync(outputPathYtdl);
            throw new Error('⚠️ File audio tải về bị lỗi (0 byte)');
          }
          return {
            title,
            dur: durationSec,
            author,
            viewCount,
            likes: 0,
            thumbnail,
            timestart,
            id,
            filePath: outputPathYtdl
          };
        }
      } catch (eYtdl) {
        
      }
    }

    // 2) Fallback: yt-dlp (web/android)
    let info;
    try {
      info = await ytDlp(url, {
        dumpSingleJson: true,
        noCheckCertificates: true,
        noWarnings: true,
        preferFreeFormats: true,
        forceIpv4: true,
        format: 'bestaudio/best',
        extractorArgs: 'youtube:player_client=web'
      });
    } catch (eWeb) {
      
      info = await ytDlp(url, {
        dumpSingleJson: true,
        noCheckCertificates: true,
        noWarnings: true,
        preferFreeFormats: true,
        forceIpv4: true,
        format: 'bestaudio/best',
        extractorArgs: 'youtube:player_client=android'
      });
    }
    

    const outputPath = path.join(MUSIC_CACHE_DIR, `${info.id}.m4a`);
    
    
    // Kiểm tra xem file đã tồn tại chưa
    if (fs.existsSync(outputPath)) {
      const stats = fs.statSync(outputPath);
      if (stats.size > 0 && stats.size <= 26214400) {
        // File đã tồn tại và hợp lệ, trả về thông tin
        return {
          title: info.title,
          dur: info.duration,
          author: info.uploader || 'YouTube Channel',
          viewCount: info.view_count || 0,
          likes: info.like_count || 0,
          thumbnail: info.thumbnail,
          timestart,
          id: info.id,
          filePath: outputPath
        };
      }
    }

    // Tải nhạc mới
    try {
      await ytDlp(url, {
        extractAudio: true,
        audioFormat: 'm4a',
        audioQuality: 0,
        output: outputPath,
        ffmpegLocation: ffmpegPath,
        forceIpv4: true,
        format: 'bestaudio/best',
        extractorArgs: 'youtube:player_client=web'
      });
      
    } catch (formatErr) {
      
      const outputPathMp3 = path.join(MUSIC_CACHE_DIR, `${info.id}.mp3`);
      
      await ytDlp(url, {
        extractAudio: true,
        audioFormat: 'mp3',
        audioQuality: 0,
        output: outputPathMp3,
        ffmpegLocation: ffmpegPath,
        forceIpv4: true,
        format: 'bestaudio/best',
        extractorArgs: 'youtube:player_client=android'
      });
      
      // trả về sớm với mp3
      if (fs.existsSync(outputPathMp3)) {
        const statsMp3 = fs.statSync(outputPathMp3);
        if (statsMp3.size > 26214400) {
          fs.unlinkSync(outputPathMp3);
          throw new Error(`⚠️ Audio thực tế ${(statsMp3.size/1048576).toFixed(2)}MB, vượt quá 25MB!`);
        }
        if (statsMp3.size === 0) {
          fs.unlinkSync(outputPathMp3);
          throw new Error('⚠️ File audio tải về bị lỗi (0 byte)');
        }
        return {
          title: info.title,
          dur: info.duration,
          author: info.uploader || 'YouTube Channel',
          viewCount: info.view_count || 0,
          likes: info.like_count || 0,
          thumbnail: info.thumbnail,
          timestart,
          id: info.id,
          filePath: outputPathMp3
        };
      }
    }

    if (fs.existsSync(outputPath)) {
      const stats = fs.statSync(outputPath);
      if (stats.size > 26214400) {
        fs.unlinkSync(outputPath);
        throw new Error(`⚠️ Audio thực tế ${(stats.size/1048576).toFixed(2)}MB, vượt quá 25MB!`);
      }
      
      if (stats.size === 0) {
        fs.unlinkSync(outputPath);
        throw new Error("⚠️ File audio tải về bị lỗi (0 byte)");
      }
    } else {
      throw new Error("⚠️ Không thể tạo file audio");
    }

    return {
      title: info.title,
      dur: info.duration,
      author: info.uploader || 'YouTube Channel',
      viewCount: info.view_count || 0,
      likes: info.like_count || 0,
      thumbnail: info.thumbnail,
      timestart,
      id: info.id,
      filePath: outputPath
    };
    
  } catch (error) {
    
    // Thử log danh sách định dạng để chẩn đoán
    try {
      const formats = await ytDlp(url, { listFormats: true, noWarnings: true, forceIpv4: true });
      // formats available (suppressed)
    } catch (_) {}
    // Dọn dẹp file lỗi nếu có
    try {
      const outputPath = path.join(MUSIC_CACHE_DIR, `${Date.now()}.m4a`);
      if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
      }
    } catch (cleanupError) {
      // Bỏ qua lỗi dọn dẹp
    }
    
    throw error;
  }
}

// Hàm tìm kiếm và tải nhạc tự động
async function searchAndDownloadMusic(api, threadId, searchQuery, uid) {
  try {
    
    // React: bỏ qua nếu API yêu cầu messageID (tránh lỗi)
    try { /* noop reaction to avoid crash when lacking messageID */ } catch {}

    const res = await yts.GetListByKeyword(searchQuery, false, 12);
    
    let vids = res.items.filter(v => v.type === 'video');
    
    
    // Lọc video có thời lượng phù hợp (dưới 20 phút)
    vids = vids.filter(v => {
      if (!v.length || !v.length.simpleText) return true;
      const durationSeconds = parseDuration(v.length.simpleText);
      return durationSeconds <= 1200;
    });

    if (vids.length === 0) {
      // Thử mở rộng truy vấn khi người dùng chỉ nói chủ đề chung chung
      const topicKeywords = /(buon|buồn|vui|remix|chill|study|sleep|edm|tik tok|tiktok|vn|viet|nhac tre|nhạc trẻ|lofi|ballad|rap|usuk|us\s*uk|kpop|k\-pop|k\spop)/i;
      const isShort = String(searchQuery).trim().split(/\s+/).length <= 2;
      const relatedQueries = [];
      if (topicKeywords.test(searchQuery) || isShort) {
        const base = String(searchQuery).trim();
        const nowYear = new Date().getFullYear();
        relatedQueries.push(
          `${base} nhạc hot ${nowYear}`,
          `${base} official audio`,
          `${base} playlist`,
          `${base} best songs`,
          `${base} remix hot`,
          `${base} topic`
        );
      }
      for (const q of relatedQueries) {
        try {
          const r2 = await yts.GetListByKeyword(q, false, 12);
          let v2 = (r2.items || []).filter(v => v.type === 'video');
          v2 = v2.filter(v => {
            if (!v.length || !v.length.simpleText) return true;
            const durationSeconds = parseDuration(v.length.simpleText);
            return durationSeconds <= 1200;
          });
          if (v2.length > 0) { vids = v2; break; }
        } catch {}
      }
      if (vids.length === 0) {
        try { /* noop */ } catch {}
        return { success: false, message: "Su không tìm thấy bài nhạc nào phù hợp 😢" };
      }
    }

    // Chọn bài đầu tiên (bài hát đầu tiên trong kết quả tìm kiếm)
    const firstVideo = vids[0];
    const videoId = firstVideo.id;
    const url = `https://www.youtube.com/watch?v=${videoId}`;
    

    // Bỏ thông báo đang tải để tránh làm phiền

    // Tải nhạc
    
    const data = await downloadMusicAndInfo(url);
    
    
    if (!fs.existsSync(data.filePath)) {
      return { success: false, message: "❌ Lỗi khi tải nhạc, Su xin lỗi 😢" };
    }

    // Bỏ gửi thông tin bài hát để tránh spam, chỉ gửi file nhạc

    // Gửi file nhạc
    setTimeout(async () => {
      if (!fs.existsSync(data.filePath)) {
        return api.sendMessage("⚠️ Lỗi: File audio không tồn tại!", threadId);
      }

      try {
        await api.sendMessage({ attachment: fs.createReadStream(data.filePath) }, threadId);
        
        try { /* noop */ } catch {}
        cleanup(data.filePath);
        
        // Không gửi thêm thông báo thành công để giảm nhiễu
        
      } catch (err) {
        try { /* noop */ } catch {}
        api.sendMessage("⚠️ Không thể gửi file audio. Vui lòng thử lại!", threadId);
      }
    }, 2000);

    return { success: true, message: "Đã tải và gửi nhạc thành công!" };

  } catch (error) {
    
    try { /* noop */ } catch {}
    
    // Xử lý các loại lỗi cụ thể
    let errorMessage = "❌ Có lỗi xảy ra khi tải nhạc";
    if (error.message.includes('vượt quá')) {
      errorMessage = error.message;
    } else if (error.message.includes('network') || error.message.includes('timeout')) {
      errorMessage = "❌ Lỗi kết nối mạng, vui lòng thử lại sau";
    } else if (error.message.includes('ffmpeg')) {
      errorMessage = "❌ Lỗi xử lý audio, vui lòng thử lại";
    }
    
    return { success: false, message: errorMessage };
  }
}

// Hàm kiểm tra và tạo thư mục cache nếu cần
function ensureMusicCacheDir() {
  try {
    if (!fs.existsSync(MUSIC_CACHE_DIR)) {
      fs.mkdirSync(MUSIC_CACHE_DIR, { recursive: true });
      console.log('✅ Đã tạo thư mục cache nhạc:', MUSIC_CACHE_DIR);
    }
  } catch (error) {
    console.error('❌ Lỗi khi tạo thư mục cache nhạc:', error);
  }
}

// Hàm dọn dẹp cache cũ - CHỈ xóa cache nhạc, KHÔNG xóa các file cache khác
function cleanupOldCache() {
  try {
    const files = fs.readdirSync(MUSIC_CACHE_DIR);
    const now = Date.now();
    const maxAge = 30 * 60 * 1000; // 30 phút
    
    // Danh sách các file cache quan trọng KHÔNG được xóa
    const protectedFiles = [
      'autoseen.txt',
      'autosenddata.json', 
      'tagadmin.json',
      'totalChat.json',
      'data.json',
      'antiIMG.json',
      'antiNameBox.json',
      'antiSpam.json',
      'BietDanh.json',
      'iCon.json',
      'Join.json',
      'Out.json',
      'Qtv.json'
    ];
    
    files.forEach(file => {
      // Bỏ qua các file cache quan trọng
      if (protectedFiles.includes(file)) {
        console.log(`🛡️ Bảo vệ file cache quan trọng: ${file}`);
        return;
      }
      
      const filePath = path.join(MUSIC_CACHE_DIR, file);
      try {
        const stats = fs.statSync(filePath);
        if (now - stats.mtime.getTime() > maxAge) {
          fs.unlinkSync(filePath);
          console.log('🗑️ Đã xóa file cache nhạc cũ:', file);
        }
      } catch (err) {
        // Bỏ qua file không thể xóa
      }
    });
  } catch (error) {
    console.error('❌ Lỗi khi dọn dẹp cache:', error);
  }
}

// Hàm xử lý tính năng gửi media tự động từ Gemini response
// Vô hiệu hóa hoàn toàn xử lý media tự động

// Hàm xử lý tính năng chửi từ Gemini response
async function processCurseFromGemini(api, threadId, reply, uid) {
  try {
    // Kiểm tra quyền superadmin
    const hasPermission = await hasSuperAdminPermission(api, uid);
    if (!hasPermission) {
      console.log(`❌ Người dùng ${uid} không có quyền superadmin - không thể sử dụng tính năng chửi`);
      return false;
    }

    // Kiểm tra xem response có chứa từ khóa "chửi" không
    const curseKeywords = /\b(chửi|curse|damn|fuck|shit|đụ|đcm|đm|địt|đéo|đít|đcm|đm|địt|đéo|đít)\b/gi;
    
    if (!curseKeywords.test(reply)) {
      return false; // Không có từ khóa chửi
    }

    console.log(`😈 Phát hiện từ khóa chửi trong response Gemini: "${reply}"`);
    
    // Tìm pattern: "chửi" + tên + câu chửi
    const cursePattern = /chửi\s+([\p{L}0-9\s]+)\s+(.+)/iu;
    const match = reply.match(cursePattern);
    
    if (!match) {
      console.log(`😈 Không tìm thấy pattern chửi hợp lệ`);
      return false;
    }

    const targetName = match[1].trim(); // Tên người bị chửi
    let curseText = match[2].trim(); // Câu chửi
    
    // Xử lý câu chửi dài - tách thành các câu ngắn hơn
    const curseSentences = curseText.split(/[.!?]+/).filter(sentence => sentence.trim().length > 0);
    
    // Nếu câu chửi quá dài, chỉ lấy câu đầu tiên
    if (curseSentences.length > 1) {
      curseText = curseSentences[0].trim();
      console.log(`😈 Tách câu chửi dài thành: "${curseText}"`);
    }
    
    console.log(`😈 Tìm thấy thông tin chửi: "${targetName}" - "${curseText}"`);
    
    // Tìm người dùng có tên gần giống nhất
    const targetUser = await findBestMatchUserSmart(api, threadId, targetName);
    
    if (!targetUser) {
      console.log(`😈 Không tìm thấy người dùng nào có tên gần giống "${targetName}"`);
      await api.sendMessage(`❌ Không tìm thấy người dùng nào có tên gần giống "${targetName}" để chửi 😢`, threadId);
      return false;
    }

    console.log(`😈 Tìm thấy người dùng để chửi: "${targetUser.name}" (${targetUser.uid})`);

    // Số lần gọi API (có thể chỉnh sửa trong config)
    const apiCallCount = global.config.CURSE_API_COUNT || 10;
    
    // Thực hiện tag + chửi nhiều lần (bỏ thông báo bắt đầu và hoàn thành)
    for (let i = 0; i < apiCallCount; i++) {
      setTimeout(async () => {
        try {
          // Tạo tin nhắn chửi với nội dung đa dạng từ câu chửi của Gemini
          const curseMessages = [
            `${curseText} @${targetUser.name}`,
            `@${targetUser.name} ${curseText}`,
            `${curseText} ${targetUser.name} ơi!`,
            `${targetUser.name} ${curseText} đi!`,
            `${curseText} @${targetUser.name} nhé!`,
            `@${targetUser.name} ${curseText} luôn!`,
            `${curseText} ${targetUser.name} đi nào!`,
            `${targetUser.name} ${curseText} thôi!`,
            // Thêm các biến thể sáng tạo
            `Ê ${targetUser.name} ${curseText}`,
            `${curseText} đi ${targetUser.name}!`,
            `${targetUser.name} à, ${curseText}`,
            `Nghe đây ${targetUser.name}: ${curseText}`,
            `${curseText} ${targetUser.name} nhé!`,
            `${targetUser.name} ơi, ${curseText}`,
            `Đây ${targetUser.name}: ${curseText}`,
            `${curseText} ${targetUser.name} à!`
          ];
          
          const randomCurse = curseMessages[Math.floor(Math.random() * curseMessages.length)];
          
          // Gửi tin nhắn chửi với tag
          await api.sendMessage({
            body: randomCurse,
            mentions: [{ tag: targetUser.name, id: String(targetUser.uid), fromIndex: randomCurse.indexOf(targetUser.name) }]
          }, threadId);
          
          console.log(`😈 Đã gửi chửi lần ${i + 1}/${apiCallCount} cho ${targetUser.name}: "${randomCurse}"`);
          
          // Delay giữa các lần gửi để tránh spam
          await new Promise(resolve => setTimeout(resolve, 2000));
          
        } catch (error) {
          console.error(`😈 Lỗi khi gửi chửi lần ${i + 1}:`, error);
        }
      }, i * 3000); // Delay 3 giây giữa mỗi lần
    }
    
    return true; // Đã xử lý chửi thành công
    
  } catch (error) {
    console.error('Lỗi khi xử lý chửi từ Gemini response:', error);
    return false;
  }
}

// Hàm xử lý lịch hẹn từ Gemini response
async function processScheduleFromGemini(api, threadId, reply, uid) {
  try {
    // Kiểm tra xem response có chứa từ khóa lịch không
    const scheduleKeywords = /\b(lịch|lich|nhắc nhở|nhac nho|hẹn|hen|reminder|schedule)\b/gi;
    
    if (!scheduleKeywords.test(reply)) {
      return false; // Không có từ khóa lịch
    }

    console.log(`📅 Phát hiện từ khóa lịch trong response Gemini: "${reply}"`);
    
    // Kiểm tra xem có phải yêu cầu hiển thị danh sách lịch không
    if (reply.toLowerCase().includes('list') || reply.toLowerCase().includes('đã tạo')) {
      console.log(`📋 Phát hiện yêu cầu hiển thị danh sách lịch`);
      return await showScheduleList(api, threadId, uid);
    }
    
    // Tìm pattern lịch hẹn: "lịch" giờ:phút ngày/tháng/năm tên lịch hẹn
    const schedulePattern = /lịch\s+(\d{1,2}:\d{2})\s+(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4})\s+(.+)/i;
    const match = reply.match(schedulePattern);
    
    if (match) {
      const timeStr = match[1]; // giờ:phút
      const dateStr = match[2]; // ngày/tháng/năm
      const title = match[3].trim(); // tên lịch hẹn
      
      console.log(`📅 Tìm thấy thông tin lịch: ${timeStr} ${dateStr} - ${title}`);
      
      // Tạo lịch hẹn
      const result = await createScheduleItem(api, threadId, uid, timeStr, dateStr, title);
      if (result.success) {
        await api.sendMessage(`📅 Su đã tạo lịch hẹn thành công!\n\n${result.message}`, threadId);
        return true;
      } else {
        await api.sendMessage(`❌ Không thể tạo lịch hẹn: ${result.message}`, threadId);
        return false;
      }
    }
    
    // Tìm pattern với từ khóa thời gian tương đối
    const relativePattern = /lịch\s+(\d{1,2}:\d{2})\s+(hôm nay|ngày mai|mai|hom nay|ngay mai)\s+(.+)/i;
    const relativeMatch = reply.match(relativePattern);
    
    if (relativeMatch) {
      const timeStr = relativeMatch[1]; // giờ:phút
      const relativeDate = relativeMatch[2].toLowerCase(); // hôm nay/ngày mai
      const title = relativeMatch[3].trim(); // tên lịch hẹn
      
      console.log(`📅 Tìm thấy lịch hẹn tương đối: ${timeStr} ${relativeDate} - ${title}`);
      
      // Tính toán ngày cụ thể
      let targetDate;
      if (relativeDate === 'hôm nay' || relativeDate === 'hom nay') {
        targetDate = moment().tz('Asia/Ho_Chi_Minh');
      } else if (relativeDate === 'ngày mai' || relativeDate === 'mai' || relativeDate === 'ngay mai') {
        targetDate = moment().tz('Asia/Ho_Chi_Minh').add(1, 'day');
      }
      
      if (targetDate) {
        const dateStr = targetDate.format('DD/MM/YYYY');
        console.log(`📅 Chuyển đổi thành ngày cụ thể: ${timeStr} ${dateStr}`);
        
        // Tạo lịch hẹn
        const result = await createScheduleItem(api, threadId, uid, timeStr, dateStr, title);
        if (result.success) {
          await api.sendMessage(`📅 Su đã tạo lịch hẹn thành công!\n\n${result.message}`, threadId);
          return true;
        } else {
          await api.sendMessage(`❌ Không thể tạo lịch hẹn: ${result.message}`, threadId);
          return false;
        }
      }
    }
    
    return false; // Không tìm thấy pattern lịch hẹn hợp lệ
    
  } catch (error) {
    console.error('Lỗi khi xử lý lịch hẹn từ Gemini response:', error);
    return false;
  }
}

// Hàm hiển thị danh sách lịch hẹn
async function showScheduleList(api, threadId, uid) {
  try {
    console.log(`📋 Đang hiển thị danh sách lịch hẹn cho thread: ${threadId}`);
    
    // Đảm bảo thư mục data tồn tại
    const dataDir = path.join(__dirname, 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    // Đường dẫn file schedule.json
    const schedulePath = path.join(dataDir, 'schedule.json');
    
    // Kiểm tra file có tồn tại không
    if (!fs.existsSync(schedulePath)) {
      await api.sendMessage(`📋 Chưa có lịch hẹn nào được tạo trong nhóm này.`, threadId);
      return true;
    }
    
    // Đọc dữ liệu lịch hẹn
    let scheduleData = [];
    try {
      const fileContent = fs.readFileSync(schedulePath, 'utf-8');
      scheduleData = JSON.parse(fileContent);
      if (!Array.isArray(scheduleData)) {
        scheduleData = [];
      }
    } catch (e) {
      console.log('❌ Lỗi khi đọc file schedule.json:', e);
      await api.sendMessage(`❌ Có lỗi xảy ra khi đọc danh sách lịch hẹn.`, threadId);
      return false;
    }
    
    // Lọc lịch hẹn theo thread hiện tại
    const threadSchedules = scheduleData.filter(x => String(x.threadId) === String(threadId));
    
    if (threadSchedules.length === 0) {
      await api.sendMessage(`📋 Chưa có lịch hẹn nào được tạo trong nhóm này.`, threadId);
      return true;
    }
    
    // Sắp xếp theo thời gian tăng dần
    threadSchedules.sort((a, b) => new Date(a.scheduleTime) - new Date(b.scheduleTime));
    
    // Tạo danh sách hiển thị
    const lines = threadSchedules.map((x, i) => {
      const scheduleTime = moment(x.scheduleTime).tz('Asia/Ho_Chi_Minh');
      const timeStr = scheduleTime.format('HH:mm DD/MM/YYYY');
      const status = x.status === 'pending' ? '⏳ Chờ xử lý' : 
                    x.status === 'completed' ? '✅ Hoàn thành' : 
                    x.status === 'cancelled' ? '❌ Đã hủy' : '❓ Không xác định';
      
      return `${i + 1}. [${x.id}] ${x.title}\n   ⏰ Thời gian: ${timeStr}\n   📊 Trạng thái: ${status}`;
    });
    
    // Tạo thông báo tổng quan
    const totalSchedules = threadSchedules.length;
    const pendingSchedules = threadSchedules.filter(x => x.status === 'pending').length;
    const completedSchedules = threadSchedules.filter(x => x.status === 'completed').length;
    
    let infoText = `📋 **DANH SÁCH LỊCH HẸN CỦA NHÓM**\n\n`;
    infoText += `📊 **Thống kê:**\n`;
    infoText += `• Tổng số lịch: ${totalSchedules}\n`;
    infoText += `• Đang chờ: ${pendingSchedules}\n`;
    infoText += `• Đã hoàn thành: ${completedSchedules}\n\n`;
    infoText += `📅 **Chi tiết lịch hẹn:**\n`;
    infoText += lines.join('\n\n');
    
    // Thêm hướng dẫn chi tiết về cách xác nhận
    if (pendingSchedules > 0) {
      infoText += `\n\n💡 **HƯỚNG DẪN XÁC NHẬN LỊCH HẸN:**\n\n1️⃣ **Thả tim ❤️** vào tin nhắn nhắc nhở → Ngưng nhắc nhở ngay lập tức\n2️⃣ **Reply "ok"** hoặc bất kỳ tin nhắn nào vào tin nhắn nhắc nhở → Xác nhận đã xem\n3️⃣ **Gửi tin nhắn bất kỳ** sau khi nhận nhắc nhở → Xác nhận đã xem\n\n🔄 Bot sẽ nhắc lại mỗi 5 phút nếu chưa có phản hồi!`;
    }
    
    // Gửi danh sách lịch hẹn
    await api.sendMessage(infoText, threadId);
    
    console.log(`✅ Đã hiển thị danh sách ${totalSchedules} lịch hẹn cho thread: ${threadId}`);
    return true;
    
  } catch (error) {
    console.error('❌ Lỗi khi hiển thị danh sách lịch hẹn:', error);
    await api.sendMessage(`❌ Có lỗi xảy ra khi hiển thị danh sách lịch hẹn: ${error.message}`, threadId);
    return false;
  }
}

// Hàm tạo lịch hẹn mới
async function createScheduleItem(api, threadId, uid, timeStr, dateStr, title) {
  try {
    // Đảm bảo thư mục data tồn tại
    const dataDir = path.join(__dirname, 'data');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    
    // Đường dẫn file schedule.json
    const schedulePath = path.join(dataDir, 'schedule.json');
    
    // Tạo file nếu chưa tồn tại
    if (!fs.existsSync(schedulePath)) {
      fs.writeFileSync(schedulePath, '[]', 'utf-8');
    }
    
    // Đọc dữ liệu hiện tại
    let scheduleData = [];
    try {
      const fileContent = fs.readFileSync(schedulePath, 'utf-8');
      scheduleData = JSON.parse(fileContent);
      if (!Array.isArray(scheduleData)) {
        scheduleData = [];
      }
    } catch (e) {
      scheduleData = [];
    }
    
    // Parse thời gian
    const timeDateStr = `${timeStr} ${dateStr}`;
    const scheduleTime = moment.tz(timeDateStr, 'HH:mm DD/MM/YYYY', 'Asia/Ho_Chi_Minh');
    
    if (!scheduleTime.isValid()) {
      return {
        success: false,
        message: 'Thời gian không hợp lệ. Định dạng: HH:mm DD/MM/YYYY'
      };
    }
    
    // Kiểm tra thời gian không được trong quá khứ
    const now = moment().tz('Asia/Ho_Chi_Minh');
    if (scheduleTime.isBefore(now)) {
      return {
        success: false,
        message: 'Không thể tạo lịch hẹn trong quá khứ'
      };
    }
    
    // Tạo item lịch hẹn mới
    const newItem = {
      id: `${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      title: title,
      scheduleTime: scheduleTime.toISOString(),
      createdAt: moment().toISOString(),
      creatorId: String(uid),
      threadId: String(threadId),
      status: 'pending',
      notified20m: false,
      responded: false,
      lastReminderAt: null
    };
    
    // Thêm vào danh sách
    scheduleData.push(newItem);
    
    // Lưu vào file
    fs.writeFileSync(schedulePath, JSON.stringify(scheduleData, null, 2), 'utf-8');
    
            // Tạo thông báo thành công
        const successMessage = `✅ **ĐÃ TẠO LỊCH HẸN THÀNH CÔNG!** ✅\n\n📅 **${newItem.title}**\n• 🆔 ID: ${newItem.id}\n• ⏰ Thời gian: ${scheduleTime.format('HH:mm DD/MM/YYYY')}\n• 🔔 Sẽ nhắc trước 20 phút và lặp lại mỗi 5 phút nếu chưa phản hồi\n\n💡 **HƯỚNG DẪN XÁC NHẬN:**\n\n1️⃣ **Thả tim ❤️** vào tin nhắn nhắc nhở → Ngưng nhắc nhở ngay lập tức\n2️⃣ **Reply "ok"** hoặc bất kỳ tin nhắn nào vào tin nhắn nhắc nhở → Xác nhận đã xem\n3️⃣ **Gửi tin nhắn bất kỳ** sau khi nhận nhắc nhở → Xác nhận đã xem\n\n🔄 Bot sẽ nhắc lại mỗi 5 phút nếu chưa có phản hồi!`;
    
    console.log(`📅 Đã tạo lịch hẹn thành công: ${newItem.title} - ${scheduleTime.format('HH:mm DD/MM/YYYY')}`);
    
    return {
      success: true,
      message: successMessage
    };
    
  } catch (error) {
    console.error('Lỗi khi tạo lịch hẹn:', error);
    return {
      success: false,
      message: `Lỗi hệ thống: ${error.message}`
    };
  }
}
