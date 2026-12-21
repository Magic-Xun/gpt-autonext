// ==UserScript==
// @name         GPT 自动继续助手
// @namespace    https://github.com/Magic-Xun/gpt-autonext
// @version      1.4.6
// @description  在指定 ChatGPT 对话内定时发送消息，支持首次附带推进约定、暂停、次数限制、发送确认和对话锁定。
// @author       GPT (maintained by Magic-Xun)
// @homepageURL  https://github.com/Magic-Xun/gpt-autonext
// @supportURL   https://github.com/Magic-Xun/gpt-autonext/issues
// @updateURL    https://raw.githubusercontent.com/Magic-Xun/gpt-autonext/main/gpt-autonext.user.js
// @downloadURL  https://raw.githubusercontent.com/Magic-Xun/gpt-autonext/main/gpt-autonext.user.js
// @match        https://chatgpt.com/*
// @match        https://chat.openai.com/*
// @run-at       document-idle
// @grant        none
// @noframes
// ==/UserScript==

(() => {
  'use strict';
  if (window.top !== window.self || document.getElementById('gpt-autonext-host')) return;

  const host = document.createElement('div');
  host.id = 'gpt-autonext-host';
  host.style.cssText = 'position:fixed;right:20px;bottom:24px;z-index:2147483646;';
  const root = host.attachShadow({mode:'open'});
  root.innerHTML = `
    <style>
      :host { all:initial; font-family:system-ui,"Microsoft YaHei",sans-serif; color-scheme:dark; }
      * { box-sizing:border-box; }
      [hidden] {display:none!important}
      .panel {position:fixed;right:var(--gan-right,16px);bottom:var(--gan-panel-bottom,90px);width:var(--gan-panel-width,248px);height:auto;max-height:var(--gan-panel-height,calc(100dvh - 140px));display:flex;flex-direction:column;justify-content:flex-start;gap:6px;overflow:hidden;overscroll-behavior:contain;padding:12px;background:#1d1d1d;color:#ececec;border:0;border-radius:13px;font-size:14px;line-height:1.45;box-shadow:inset 0 0 0 1px #ffffff0b,inset 0 1px 1px #ffffff12,inset 0 -1px 2px #0004;}
      .panel > * {flex-shrink:0;min-width:0;}
      .panel[data-compact="true"] {padding:8px;gap:3px!important;font-size:12px!important;line-height:1.3;}
      .panel[data-compact="true"] #message {height:40px;}
      .panel[data-compact="true"] textarea,.panel[data-compact="true"] input {padding:4px 5px;}
      .panel[data-compact="true"] input[type=checkbox] {padding:0;}
      .panel[data-compact="true"] .stats,.panel[data-compact="true"] .diagnosticBox {padding:6px;}
      .panel[data-compact="true"] .controls button {padding:4px 3px;}
      .panel[data-compact="true"] .stats strong {font-size:17px;}
      .panel[data-compact="true"] .head {padding:2px 0;}
      .panel[data-compact="true"] label {margin-top:1px;margin-bottom:2px;}
      .panel[data-overflow="true"] {overflow:auto;}
      .option:has(#previewDetails) {align-items:flex-start;}
      .option:has(#previewDetails) > .help {margin-top:2px;}
      .panel > label {margin-bottom:0;}
      .panel > #message {flex-shrink:0;}
      .panel:has(#previewDetails[open]),.panel:has(#showDiagnostics:checked) {justify-content:flex-start;}
      .head,.row {display:flex;align-items:center;gap:5px;justify-content:space-between;}
      .head {font-size:14px;font-weight:650;margin-bottom:2px;position:sticky;top:-12px;padding:5px 0;background:#1d1d1d;z-index:2;}
      .head span {min-width:0;overflow-wrap:anywhere;}
      label {display:block;margin:3px 0 4px;}
      textarea,input,select {font:inherit;color:inherit;background:#292929;border:1px solid #3c3c3c;border-radius:7px;padding:7px 8px;width:100%;min-width:0;}
      textarea {resize:vertical;min-height:34px;max-height:80px;}
      #message {height:62px;max-height:120px;}
      input[type=checkbox] {width:auto;margin:0 5px 0 0;vertical-align:middle;accent-color:#a3a3a3;}
      .two {display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:7px;}
      button {font:inherit;cursor:pointer;border:1px solid #414141;border-radius:7px;background:#292929;color:#ececec;padding:7px 5px;}
      button:disabled {opacity:.45;cursor:default;}
      button.primary {background:#ececec;color:#212121;border-color:#ececec;}
      button.stop {color:#f2a5a5;}
      .controls {display:flex;gap:5px;margin-top:3px;}
      .controls button {flex:1;min-width:0;white-space:nowrap;}
      .stats,.diagnosticBox {margin-top:3px;padding:10px;border:1px solid #373737;border-radius:9px;background:#252525;}
      .stats strong {font-size:21px;font-variant-numeric:tabular-nums;}
      .muted {font-size:12px;color:#aaa;}
      .status {margin-top:5px;overflow-wrap:anywhere;max-height:48px;overflow:auto;}
      .log {white-space:pre-wrap;height:var(--gan-log-height,48px);min-height:0;overflow:auto;font-size:11px;color:#b4b4b4;margin:4px 0;overflow-wrap:anywhere;}
      .diagnosticBox .tools {display:flex;flex-wrap:wrap;gap:4px;}
      #diagArea {height:var(--gan-detail-height,150px);min-height:0;overflow:auto;overscroll-behavior:contain;margin-top:5px;}
      #diagReport {height:72px!important;max-height:100px!important;resize:vertical;}
      .bubble {display:grid;place-items:center;width:var(--gan-bubble-size,52px);height:var(--gan-bubble-size,52px);padding:0;background:var(--gan-surface-bg,#1a1a1a);color:#ececec;border:0;border-radius:50%;box-shadow:inset 0 0 0 1px #ffffff0b,inset 0 1px 1px #ffffff12,inset 0 -1px 2px #0004;transition:filter .15s;}
      .bubble:hover {filter:brightness(1.13);}
      .bubble:focus-visible,button:focus-visible {outline:2px solid #777;outline-offset:2px;}
      .bubble svg {display:block;width:32%;height:32%;pointer-events:none;}
      .bubble[data-state="paused"] {color:#e6b66b;}
      .bubble[aria-expanded="true"] {color:#ececec;}
      .mini {padding:4px 6px;font-size:12px;}
      details {margin:5px 0;font-size:13px;}
      summary {cursor:pointer;}
      .preview {white-space:pre-wrap;overflow-wrap:anywhere;height:var(--gan-preview-height,100px);min-height:0;overflow:auto;padding:5px;border:1px solid #424242;border-radius:6px;margin-top:4px;}
      .option {display:flex;align-items:center;gap:5px;margin:2px 0;}
      .option label {flex:1;min-width:0;margin:0;}
      .help {flex:none;width:17px;height:17px;display:inline-grid;place-items:center;border:1px solid #5a5a5a;border-radius:50%;color:#b4b4b4;font-size:11px;line-height:1;cursor:help;}
      .help:hover,.help:focus {color:#fff;border-color:#888;}

    </style>
    <button id="bubble" class="bubble" type="button" data-state="idle" aria-label="自动继续助手：未启动，点击展开" aria-expanded="false" aria-controls="panel" title="未启动 · 点击展开">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path id="playIcon" d="M8 4.5 L20 12 L8 19.5 Z" fill="currentColor"/><rect id="stopIcon" x="5" y="5" width="14" height="14" rx="1.5" fill="currentColor" hidden/><path id="closeIcon" d="M6 6 L18 18 M18 6 L6 18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" hidden/></svg>
    </button>
    <div id="panel" class="panel" hidden>
      <div class="head"><span>GPT 自动继续助手</span><button id="collapse" class="mini" title="收起面板（不停止任务）">−</button></div>
      <label for="message">自动发送内容</label>
      <textarea id="message" maxlength="1000">下一步</textarea>
      <div class="two">
        <div><label for="minutes">间隔（分钟）</label><input id="minutes" type="number" min="0" max="1440" step="1" value="10"></div>
        <div><label for="max">最多发送次数</label><input id="max" type="number" min="1" max="100" step="1" value="12"></div>
      </div>
      <div class="option"><label for="timing">发送模式</label><span class="help" tabindex="0" title="回复后计时：从本轮回复完成后开始等待，间隔为 0 时通过安全检查后立即继续。固定周期：从上次实际发送开始计时，间隔至少为 1 分钟，到期仍在生成则继续等待，不补发错过的周期。两种模式均须通过回复核验和安全检查。" aria-label="发送模式说明">?</span></div>
      <select id="timing" aria-label="发送模式"><option value="reply">回复后计时</option><option value="fixed">固定周期</option></select>
      <div class="option"><label><input id="marker" type="checkbox" checked>识别停止标记</label><span class="help" tabindex="0" title="手动启动时忽略已完成的历史停止标记；提前启动时检测正在生成的回复及后续新回复正文末尾的【任务完成】或【等待人工确认】（允许后附文件卡片）。关闭此项也会关闭首次附带约定。" aria-label="停止标记说明">?</span></div>
      <div class="option"><label><input id="first" type="checkbox" checked>首次附带约定</label><span class="help" tabindex="0" title="首次消息自动匹配发送内容；后续仅发送上方内容。预览实时更新。" aria-label="首次约定说明">?</span></div>
      <div class="option"><label><input id="immediate" type="checkbox" checked>立即发送首条</label><span class="help" tabindex="0" title="可以在回复生成时提前启动并跟随，确认回复结束及页面空闲后发送。未勾选则回复结束后等待完整间隔。" aria-label="立即发送说明">?</span></div>
      <div class="option"><details id="previewDetails" style="flex:1;margin:0;min-width:0"><summary>预览首次发送内容</summary><div class="preview" id="preview"></div></details><span class="help" tabindex="0" title="仅绑定当前对话；生成中、有草稿或附件时等待；刷新后不自动运行。" aria-label="安全机制说明">?</span></div>
      <div class="stats">
        <div class="two"><div><div class="muted">已确认发送</div><strong id="count">0 / 12</strong></div><div><div class="muted">下次发送</div><strong id="clock">--:--</strong></div></div>
        <div class="status" id="status" role="status">未启动</div>
      </div>
      <div class="controls"><button id="start" class="primary">开始</button><button id="pause" disabled>暂停</button><button id="stop" class="stop" disabled>停止</button></div>
      <div class="option"><label><input id="showDiagnostics" type="checkbox">显示日志 / 诊断</label><span class="help" tabindex="0" title="默认隐藏诊断区；运行日志仍在内存中记录，勾选即可查看。" aria-label="诊断说明">?</span></div>
      <div id="diagnosticBox" class="diagnosticBox" hidden><div class="muted">运行日志 / 诊断</div><div id="log" class="log" aria-live="off"></div><div class="tools"><button id="diagnose" type="button" class="mini" >检查页面兼容性</button>
      <button id="detailDiag" type="button" class="mini" >详细诊断</button></div>
      <div id="diagArea" hidden><div class="muted">仅采集结构及通用控件标签，不记录正文、草稿内容、完整网址或 Cookie。请在复制前检查报告。</div><textarea id="diagReport" readonly style="font-family:monospace;font-size:10px" aria-label="详细诊断报告"></textarea><button id="copyDiag" type="button" class="mini">复制诊断报告</button><button id="pickComposer" type="button" class="mini">定位输入框</button><button id="pickUser" type="button" class="mini">定位用户消息</button><button id="pickAssistant" type="button" class="mini">定位助手消息</button><button id="captureButtons" type="button" class="mini">采集输入后按钮</button><button id="closeDiag" type="button" class="mini">收起诊断</button><div id="diagHint" class="muted"></div></div></div>
    </div>`;
  document.body.appendChild(host);
  const $ = id => root.getElementById(id);
  const S = {mode:'idle', path:'', message:'', firstMessage:'', interval:0, timing:'reply', max:12, count:0, due:0,
    remaining:0, marker:true, startupReply:false, firstDelay:0, busy:false, epoch:0, lastUser:null, lastAssistant:null, awaitingReply:false, previousAssistant:null, replyWaitSince:0, replyIdleSince:0, remountSince:0, scrollTarget:null, followResult:"未开始", pending:null, note:'未启动', cleanSince:0};
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const isVisible = el => !!(el && el.isConnected && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  // Lock the complete route, including query/hash for alternative conversation routes.
  const path = () => location.origin + location.pathname.replace(/\/$/, '') + location.search + location.hash;
  function isChat() {
    const u = new URL(location.href);
    if (/(?:^|\/)(?:c|chat|conversation)\/[A-Za-z0-9_-]{8,}(?:\/|$)/i.test(u.pathname)) return true;
    // Only accept explicitly named conversation identifiers, not generic project/GPT pages.
    return ['conversationId','conversation_id','chatId','chat_id'].some(k => /^[A-Za-z0-9_-]{8,}$/.test(u.searchParams.get(k) || ''));
  }
  function say(msg) { S.note = msg; $('status').textContent = msg; }
  function log(msg) {
    const entries = $('log').textContent.split('\n').filter(Boolean);
    entries.unshift(new Date().toLocaleTimeString() + '  ' + msg);
    $('log').textContent = entries.slice(0, 7).join('\n');
  }
  // Explicit role evidence only: never infer an author from left/right layout.
  const roleLabels = {user:['User','User message','You said','用户消息','你说','您说'], assistant:['Assistant','Assistant message','ChatGPT','ChatGPT said','ChatGPT 说','助手消息','助手回复']};
  function turn(role) {
    const selectors = [
      `[data-message-author-role="${role}"]`, `[data-turn="${role}"]`,
      `[data-role="${role}"]`, `[data-author-role="${role}"]`,
      `[data-testid="${role}-message"]`,
      ...(role === 'user' ? ['[data-user-message-bubble]'] : ['[data-chatgpt-assistant-response]'])
    ];
    const nodes = [...document.querySelectorAll(selectors.join(','))];
    for (const el of document.querySelectorAll('article,[role="article"],[role="group"][aria-label]')) {
      const label = (el.getAttribute('aria-label') || '').trim();
      const labelledBy = (el.getAttribute('aria-labelledby') || '').split(/\s+/).filter(Boolean);
      const labelled = labelledBy.length === 1 ? document.getElementById(labelledBy[0]) : null;
      const heading = labelled && /^(H[1-6])$/.test(labelled.tagName) ? labelled.textContent.trim() : '';
      const matches = v => roleLabels[role].some(l => l.toLowerCase()===v.replace(/[:：]$/,'').trim().toLowerCase());
      if (matches(label) || matches(heading)) nodes.push(el);
    }
    const valid = [...new Set(nodes)].filter(el=>el.isConnected && !el.closest('form,nav,aside,[aria-hidden="true"],[hidden]'));
    // Prefer the innermost explicit message node, then document order.
    const leaf = valid.filter(el=>!valid.some(other=>el!==other && el.contains(other)));
    leaf.sort((a,b)=>a===b?0:(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING)?-1:1);
    return leaf.at(-1) || null;
  }
  function key(el) {
    if (!el) return null;
    // The user's report confirms these wrappers. Attribute values stay local.
    const accepted = el.closest('[data-accepted-prompt-id]')?.getAttribute('data-accepted-prompt-id');
    if (accepted) return 'prompt:' + accepted;
    const transcript = el.closest('[data-transcript-key]')?.getAttribute('data-transcript-key');
    if (transcript) return 'transcript:' + transcript;
    const wrapper = el.closest('[data-turn-id], [data-testid^="conversation-turn-"]');
    const id = el.getAttribute('data-message-id') || el.closest('[data-message-id]')?.getAttribute('data-message-id') || el.querySelector('[data-message-id]')?.getAttribute('data-message-id') || wrapper?.getAttribute('data-turn-id');
    return id || el;
  }
  function textOf(el) {
    if (!el) return '';
    const content = (el.matches('[data-user-message-bubble]') ? el.querySelector('[data-thread-reading-passage]') : null) || (el.matches('[data-chatgpt-assistant-response]') ? el.querySelector('[data-response-body]') : null) || el.querySelector('[data-message-author-role], [data-message-content]') || (el.matches('[data-turn="user"],[data-role="user"],[data-testid="user-message"]') ? el.querySelector('.whitespace-pre-wrap') : null) || el;
    return (content.innerText || content.textContent || '').trim();
  }
  // Long user messages can be rendered as a clipped preview. A newly
  // accepted prompt ID plus a substantial matching preview and an empty
  // composer can acknowledge a send without relying on hidden message text.
  function verifySentUser(user, pending) {
    if (!user || !pending) return '';
    const expected = comparable(pending.expected);
    const passage = user.querySelector('[data-thread-reading-passage]') || user;
    const actual = [textOf(user), passage.textContent || ''].map(comparable);
    if (actual.some(v=>v === expected)) return 'full';
    // textContent may omit paragraph separators; compare whitespace-free
    // only for full-length equality, never as an arbitrary substring.
    const compact = v=>v.replace(/\s/gu,'');
    if (actual.some(v=>compact(v) === compact(expected))) return 'full';
    const accepted = user.closest('[data-accepted-prompt-id]');
    const id = accepted?.getAttribute('data-accepted-prompt-id');
    if (!id || 'prompt:'+id === pending.old || key(user) !== 'prompt:'+id) return '';
    const scope = accepted;
    const expandLabel = /^(?:显示更多|展开(?:全文|消息)?|阅读更多|Show more|Read more|Expand(?: message)?)$/i;
    const hasExpand = [...scope.querySelectorAll('button,[role="button"],a')].some(el=>
      expandLabel.test((el.getAttribute('aria-label') || el.textContent || '').trim())) ||
      (scope.innerText || '').split('\n').some(line=>expandLabel.test(line.trim()));
    const clamped = !!passage.closest('[class*="line-clamp-"]');
    const preview = actual.some(v=>{
      const clipped = /(?:\.{3,}|…+)\s*$/.test(v);
      if (!hasExpand && !(clamped && clipped)) return false;
      const prefix = v.replace(/\s*(?:显示更多|Show more|Read more)\s*$/i,'').replace(/\s*(?:\.{3,}|…+)\s*$/,'').trim();
      return prefix.length>=80 && prefix.length<expected.length && expected.startsWith(prefix);
    });
    if (!preview) return '';
    const box = composer() || (pending.box?.isConnected ? pending.box : null);
    if (!box || draft(box) || blocked(box)) return '';
    return 'collapsed';
  }
  // Assistant IDs are distinct from accepted prompt IDs and turn wrapper IDs.
  // A shared transcript key is not evidence that two assistant replies are identical.
  function assistantSnapshot(el) {
    if (!el) return null;
    const ids = new Set();
    for (const attr of ['data-message-id','data-dil-message-id','data-dil-source-message-id','data-chatgpt-selection-message-id']) {
      for (const node of [el,...el.querySelectorAll(`[${attr}]`)]) {
        const value=node.getAttribute(attr);
        if(value) ids.add(attr+':'+value);
      }
    }
    return {el,ids,text:comparable(textOf(el)),fallback:key(el)};
  }
  function follows(user,reply) {
    return !!(user && reply && user!==reply && !user.contains(reply) && !reply.contains(user) &&
      (user.compareDocumentPosition(reply) & Node.DOCUMENT_POSITION_FOLLOWING));
  }
  function replyForUser(user=turn('user')) {
    if(!user) return null;
    const candidates=[...document.querySelectorAll('[data-chatgpt-assistant-response]')]
      .filter(el=>follows(user,el)&&!el.closest('form,nav,aside,[aria-hidden="true"],[hidden]'));
    const scope=user.closest('[data-talvt-turn-state]');
    const sameTurn=scope?candidates.filter(el=>scope.contains(el)):[];
    return sameTurn.at(-1)||candidates.at(-1)||(follows(user,turn('assistant'))?turn('assistant'):null);
  }
  function replyAfterUser(user=turn('user')) { return !!replyForUser(user); }
  function freshReply(user,before) {
    const el=replyForUser(user), now=assistantSnapshot(el);
    if(!now || !now.text) return {ok:false,reason:'尚未找到本轮用户消息之后的非空回复'};
    if(!before) return {ok:true,reason:'新用户消息后的回复'};
    const differentIds=now.ids.size&&before.ids.size&&![...now.ids].some(id=>before.ids.has(id));
    if(differentIds) return {ok:true,reason:'独立助手消息标识已更新'};
    if(now.el!==before.el && before.el.isConnected && follows(before.el,user)) {
      return {ok:true,reason:'旧回复仍在新用户消息之前，新回复位于其后'};
    }
    const scope=user?.closest('[data-talvt-turn-state]');
    const sameTurn=!!(scope&&scope.contains(el));
    if(now.el!==before.el && sameTurn && now.text!==before.text) {
      return {ok:true,reason:'本轮独立回复正文已更新'};
    }
    if(now.el===before.el && sameTurn && now.text!==before.text &&
      (differentIds || !before.ids.size || !now.ids.size)) {
      return {ok:true,reason:'本轮复用回复节点的正文已更新'};
    }
    if(now.fallback!==before.fallback && now.el!==before.el && now.text!==before.text &&
       (!before.ids.size || !now.ids.size)) return {ok:true,reason:'新回复节点及正文已更新'};
    return {ok:false,reason:'回复已出现，但尚不能与发送前的回复区分'};
  }
  // Follow the transcript after our own send or during an explicitly armed existing reply. Never click arbitrary arrows,
  // scroll previews, or scroll the assistant's own controls.
  function followLatest() {
    if (S.mode!=='running' || path()!==S.path || conflictingWindow()) return false;
    const anchor=turn('user') || turn('assistant');
    const wrapper=anchor?.closest('[data-talvt-turn-state],[data-turn-transcript],article,[data-turn-id]') || anchor;
    let candidate=null, fallback=null;
    for(let el=wrapper?.parentElement; el && el!==document.body && el!==document.documentElement; el=el.parentElement) {
      if(el===host || el.closest('form,nav,aside,[role="dialog"],[aria-modal="true"],[hidden],[inert]')) break;
      const style=getComputedStyle(el);
      if(!/^(auto|scroll|overlay)$/.test(style.overflowY) || el.clientHeight<80) continue;
      if(!fallback) fallback=el;
      if(el.scrollHeight>el.clientHeight+2) {candidate=el;break;}
    }
    const cached=S.scrollTarget;
    if(!candidate && cached?.isConnected && !cached.closest('form,nav,aside,[role="dialog"],[hidden],[inert]') && (!anchor || cached.contains(anchor))) candidate=cached;
    const docScroller=document.scrollingElement;
    if(!candidate && anchor && docScroller && docScroller.contains(anchor) && docScroller.scrollHeight>docScroller.clientHeight+2) candidate=docScroller;
    const target=candidate || fallback;
    if(!target) {S.followResult='未发现可滚动的对话容器';return false;}
    S.scrollTarget=target;
    const bottom=Math.max(0,target.scrollHeight-target.clientHeight);
    const before=target.scrollTop;
    if(Math.abs(bottom-before)>2) {
      // Instant scroll avoids stacking smooth animations on a streaming reply.
      target.scrollTo({top:bottom,behavior:'instant'});
      S.followResult='已请求滚动到对话底部';
      return true;
    }
    S.followResult='对话已在底部';return false;
  }
  function modernComposer(box) {return !!box?.closest('form[data-chatgpt-composer]');}
  function modernIdle(box) {
    // This control was observed in the report with an empty, idle composer.
    // Require positive idle evidence on this layout before inserting a message.
    return !modernComposer(box) || [...box.closest('form').querySelectorAll('button[data-composer-voice-start]')].some(el=>isVisible(el)&&!el.disabled&&el.getAttribute('aria-disabled')!=='true');
  }
  function historyMatches() {
    if (key(turn('user')) !== S.lastUser) return false;
    // Some layouts virtualize older user turns. In that case anchor the visible
    // assistant turn; any unexpected history change stops the run.
    return S.lastUser !== null || (S.lastAssistant !== null && key(turn('assistant')) === S.lastAssistant);
  }
  function diagnostic() {
    return `网址识别：${isChat()?'通过':'未通过'}；用户消息：${turn('user')?'已识别':'未识别'}；助手消息：${turn('assistant')?'已识别':'未识别'}；输入框：${composer()?'已识别':'未识别'}`;
  }
  const normalize = s => s.replace(/\r\n/g,'\n').trim();
  // Rich-text editors can represent paragraph breaks differently from rendered messages.
  const comparable = s => normalize(s).replace(/\s+/gu, ' ');
  function makeFirstMessage(msg, enabled) {
    if (!enabled) return msg;
    return `${msg}

接下来我将通过脚本定时重复发送以下消息（与本条消息开头的指令一致）：

${msg}

请结合当前对话的任务、上下文以及此前已确定的要求执行该指令，保留全部既有约束。每次完成本轮工作后，说明实际结果和剩余工作；下一次收到相同消息时，从尚未完成的部分继续。对于已确定且无需人工决策的事项，无需反复询问是否继续。

如果遇到涉及费用、永久删除、不可逆修改、安全风险或者必须由我决定的问题，请停止相关操作，并在回答的最后单独一行输出：

【等待人工确认】

如果当前任务及已明确的后续工作全部完成，请在回答的最后单独一行输出：

【任务完成】

其他情况下不要在回答末尾使用上述两个标记。请勿为了持续推进而虚构工作成果或重复已经完成的工作。`;
  }
  function nextMessage() { return S.count === 0 ? S.firstMessage : S.message; }
  function updatePreview() {
    $('preview').textContent = makeFirstMessage(normalize($('message').value), $('marker').checked && $('first').checked);
  }
  function composer() {
    const valid = el => isVisible(el) && !!el.closest('form') &&
      (el.isContentEditable || el instanceof HTMLTextAreaElement) &&
      el.getAttribute('aria-disabled')!=='true' && !el.disabled && !el.readOnly;
    const preferred = [...document.querySelectorAll('#prompt-textarea,form[data-chatgpt-composer] [data-composer-markdown][role="textbox"][contenteditable="true"]')].filter(valid);
    if (preferred.length) return preferred.length === 1 ? preferred[0] : null;
    // Confirmed by the user's actual DOM diagnostic, not a speculative ID.
    const candidates = [...document.querySelectorAll('form [role="textbox"][contenteditable="true"]')].filter(valid);
    return candidates.length === 1 ? candidates[0] : null;
  }
  // Layout only. The automation and verification state machines are unchanged.
  const margin = 10, rightMargin = 16;
  let observedForm = null, observedSurface = null, layoutQueued = false;
  // Remember a genuine single-row measurement, never the expanded editor height.
  let singleHeight = 52, singleBottom = 24, measuredSingle = false, lastWidth = 0;
  let layoutBlocked = false;
  let conflictActive = false;
  // Only inspect visible native UI; never inspect the contents of files or messages.
  // Right split panes need geometry detection because they need not expose dialog roles.
  function conflictingWindow(box = composer()) {
    const w=document.documentElement.clientWidth, h=document.documentElement.clientHeight;
    const visibleRect=el=>{
      if(!el || el===host || !isVisible(el) || el.closest('[aria-hidden="true"],[inert]')) return null;
      const r=el.getBoundingClientRect();
      return r.width>=24 && r.height>=18 && r.right>0 && r.left<w && r.bottom>0 && r.top<h ? r:null;
    };
    for(const el of document.querySelectorAll('dialog[open],[role="dialog"],[role="alertdialog"],[aria-modal="true"],[role="menu"],[role="listbox"]')) {
      if(visibleRect(el)) return true;
    }
    const form=box?.closest('form') || [...document.querySelectorAll('form[data-chatgpt-composer]')].find(isVisible);
    const f=visibleRect(form);
    if(!f) return true; // no safe composer context (full screen preview etc.)
    // A dramatically left-shifted composer is a conservative split-pane signal.
    if(w>=700 && f.right < w*.64 && (f.left+f.right)/2 < w*.44) return true;
    // Locate an occupied tall right-side pane, without relying on obfuscated classes.
    // Ignore the assistant's own host, and large ancestors spanning the conversation.
    const seen=new Set();
    for(const x of [w-6,w-30,w-80,w-140]) {
      if(x<Math.max(f.right-10,0)) continue;
      for(const y of [h*.14,h*.32,h*.52,h*.73]) {
        for(let el of (document.elementsFromPoint(x,y)||[])) {
          for(;el && el!==document.body && el!==document.documentElement;el=el.parentElement) {
            if(seen.has(el)) continue;
            seen.add(el);
            const r=visibleRect(el);
            if(!r || el===host || el.contains(form) || r.left<Math.max(w*.28,f.right-16) || r.right<w-45 || r.width<140 || r.height<h*.40) continue;
            // Actual preview/summary panels contain controls or document content.
            // Pure empty gutters and decorative layers are not enough.
            if(el.querySelector('button,a,[role="button"],h1,h2,h3,pre,article,iframe,canvas,video,img,[role="document"]')) return true;
          }
        }
      }
    }
    return false;
  }
  function applyConflictState(active) {
    if(active) {
      $('panel').hidden=true;
      host.style.visibility='hidden';
      layoutBlocked=true;
      if(!conflictActive) {
        S.cleanSince=0;
        log('检测到弹窗或右侧分栏，已自动避让');
      }
    } else if(conflictActive) {
      // Never reopen the old panel after a preview closes.
      $('panel').hidden=true;
      S.cleanSince=0;
      log('冲突窗口已关闭，恢复悬浮球');
    }
    conflictActive=active;
    if(active) syncBubble();
  }
  const layoutObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(queueLayout) : null;
  function queueLayout() {
    if (layoutQueued) return;
    layoutQueued = true;
    requestAnimationFrame(() => { layoutQueued = false; updateLayout(); });
  }
  // Bottom-anchored panel: natural height when optional sections are closed,
  // bounded natural growth with one open, fill the safe region with both open.
  function fitPanelContents(available) {
    const panel=$('panel');
    if(panel.hidden) return;
    const preview=$('preview'), logBox=$('log'), detail=$('diagArea');
    const previewOpen=$('previewDetails').open, diagOpen=!$('diagnosticBox').hidden;
    const fill=previewOpen && diagOpen;
    const areas=[];
    if(previewOpen) areas.push({el:preview,prop:'--gan-preview-height',base:12,min:34,preferred:145,weight:3});
    if(diagOpen) {
      areas.push({el:logBox,prop:'--gan-log-height',base:0,min:24,preferred:68,weight:2});
      if(!detail.hidden) areas.push({el:detail,prop:'--gan-detail-height',base:0,min:48,preferred:150,weight:4});
    }
    const scrolls=areas.map(a=>a.el.scrollTop), oldScroll=panel.scrollTop;
    const usedHeight=()=>{
      const cs=getComputedStyle(panel), children=[...panel.children].filter(el=>!el.hidden && getComputedStyle(el).display!=='none');
      const n=v=>parseFloat(v)||0;
      return n(cs.borderTopWidth)+n(cs.borderBottomWidth)+n(cs.paddingTop)+n(cs.paddingBottom)+Math.max(0,children.length-1)*n(cs.rowGap)+children.reduce((sum,el)=>{
        const style=getComputedStyle(el);
        return sum+el.getBoundingClientRect().height+n(style.marginTop)+n(style.marginBottom);
      },0);
    };
    panel.style.height='auto';
    panel.dataset.overflow='false';
    panel.dataset.compact='false';
    for(const a of areas) host.style.setProperty(a.prop,`${a.base}px`);
    const minimum=areas.reduce((sum,a)=>sum+Math.max(0,a.min-a.base),0);
    let free=Math.floor(available-usedHeight()-2);
    if(free<minimum) {
      panel.dataset.compact='true';
      free=Math.floor(available-usedHeight()-2);
    }
    const overflow=free<minimum;
    const preferred=areas.reduce((sum,a)=>sum+a.preferred-a.base,0);
    const budget=Math.max(minimum,fill?free:Math.min(preferred,free),0);
    const weights=areas.reduce((sum,a)=>sum+a.weight,0);
    let allocated=0;
    for(const [i,a] of areas.entries()) {
      const minExtra=Math.max(0,a.min-a.base);
      const extra=i===areas.length-1?budget-allocated:minExtra+Math.floor((budget-minimum)*a.weight/weights);
      allocated+=extra;
      host.style.setProperty(a.prop,`${a.base+extra}px`);
    }
    if(fill) panel.style.height=`${Math.floor(available)}px`;
    panel.dataset.overflow=String(overflow || panel.scrollHeight>panel.clientHeight+1);
    areas.forEach((a,i)=>{a.el.scrollTop=scrolls[i];});
    panel.scrollTop=panel.dataset.overflow==='true'?oldScroll:0;
  }
  function updateLayout() {
    const w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    const panel = $('panel'), bubble = $('bubble');
    const box = composer();
    applyConflictState(conflictingWindow(box));
    if(conflictActive) return;
    const form = box?.closest('form') || [...document.querySelectorAll('form[data-chatgpt-composer]')].find(isVisible) || null;
    const surface = box?.closest('[data-composer-dark][data-composer-layout]') || form?.querySelector('[data-composer-dark][data-composer-layout]') || box?.closest('[data-composer-body]') || form;
    if (observedForm !== form || observedSurface !== surface) {
      layoutObserver?.disconnect();
      if (form) layoutObserver?.observe(form);
      if (surface && surface !== form) layoutObserver?.observe(surface);
      observedForm = form; observedSurface = surface;
    }
    const valid = r => r && r.width > 0 && r.height > 0 && r.top < h && r.bottom > 0;
    const fr = form?.getBoundingClientRect(), sr = surface?.getBoundingClientRect();
    const f = valid(fr) ? fr : valid(sr) ? sr : null;
    const r = valid(sr) ? sr : f;
    // Only accept plausible opaque dark backgrounds. The composer can expose a transparent wrapper.
    let bg = '#1a1a1a';
    for (const el of [surface, box?.closest('[data-composer-body]'), form]) {
      if (!el) continue;
      const color = getComputedStyle(el).backgroundColor;
      const m = color.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+))?\s*\)$/);
      if (m && (m[4] === undefined || Number(m[4]) >= .9) && Math.max(+m[1],+m[2],+m[3]) <= 85 && Math.max(+m[1],+m[2],+m[3]) > 0) { bg = color; break; }
    }
    host.style.setProperty('--gan-surface-bg', bg);
    // Use the native single-line height only. Do not grow or move the ball upward with attachments.
    if (r) {
      const editorHeight = box?.getBoundingClientRect().height || 0;
      const lh = box ? parseFloat(getComputedStyle(box).lineHeight) || 24 : 24;
      const oneLine = r.height >= 32 && r.height <= 76 && editorHeight <= lh * 1.5 && !form?.querySelector('[data-composer-attachment],[data-composer-file],[data-upload-progress]');
      if (oneLine) { singleHeight = r.height; singleBottom = Math.max(0,h-r.bottom); measuredSingle = true; }
      else if (!measuredSingle || Math.abs(w-lastWidth)>2) singleBottom = Math.max(0,h-r.bottom);
    }
    lastWidth = w;
    const size = singleHeight;
    const bubbleBottom = Math.max(0,singleBottom);
    const floor = h - bubbleBottom - size - margin;
    // Mirror the small gap above the renewal control below it. Keep the
    // actual header protected; use a conservative fallback when not present.
    let headerBottom=0, renewalTop=null, renewalBottom=0, navBottom=0;
    for (const el of document.querySelectorAll('header,[role="banner"],button,a,[role="button"]')) {
      const b=el.getBoundingClientRect();
      if (b.top < -2 || b.top > 80 || b.bottom > 140 || b.width <= 0 || b.height <= 0 || !isVisible(el)) continue;
      if(el.matches('header,[role="banner"]')) {headerBottom=Math.max(headerBottom,b.bottom);continue;}
      const labels=[el.getAttribute('aria-label'),el.getAttribute('title'),el.textContent].map(v=>(v||'').trim());
      if(labels.some(v=>/^(?:续订|升级|Renew|Upgrade|Subscribe|Manage subscription)$/i.test(v))) {
        if(b.right>w*.65){renewalTop=b.top;renewalBottom=b.bottom;}
      }
      if(b.right>w*.75 && b.top<40 && b.bottom<80) navBottom=Math.max(navBottom,b.bottom);
    }
    const top=Math.ceil(Math.max(headerBottom+2,navBottom+4,renewalTop===null?48:renewalBottom+Math.max(4,Math.min(24,renewalTop))));
    const available=Math.max(0,floor-top);
    // Use the whole visible message column, not just the latest short message.
    // If the gutter is too narrow, fail closed instead of covering the conversation.
    const rects=[...document.querySelectorAll('[data-user-message-bubble],[data-chatgpt-assistant-response],[data-response-body],[data-message-author-role],[data-turn="user"],[data-turn="assistant"]')].filter(isVisible).map(el=>el.getBoundingClientRect()).filter(b=>valid(b)&&b.right>0&&b.left<w);
    const composerRight=Math.max(r?.right||0,f?.right||0);
    const contentRight=Math.max(composerRight,...rects.map(b=>b.right),0);
    const gutter=Math.floor(w-rightMargin-contentRight-margin);
    const width=Math.min(248,gutter);
    const ballFits=!!r && w-rightMargin-composerRight>=size+margin && bubbleBottom+size<=h;
    const canOpen=ballFits && width>=176 && available>=240;
    layoutBlocked=!canOpen;
    host.style.setProperty('--gan-panel-width',`${Math.max(0,width)}px`);
    panel.style.fontSize=width<205?'12px':'14px';
    panel.style.gap=available<560?'3px':'6px';
    host.style.setProperty('--gan-panel-height',`${Math.floor(available)}px`);
    host.style.setProperty('--gan-bubble-size',`${size}px`);
    if (!panel.hidden && !canOpen) { panel.hidden=true; }
    bubble.hidden=false;
    syncBubble();
    // Both anchor to the baseline, not to the top of the expanding editor.
    host.style.right=`${rightMargin}px`;
    host.style.setProperty('--gan-right',`${rightMargin}px`);
    host.style.setProperty('--gan-panel-bottom',`${Math.max(0,h-floor)}px`);
    host.style.bottom=`${bubbleBottom}px`;
    // No overlay of the native input, even on narrow screens. Restore when space returns.
    host.style.visibility=panel.hidden&&!ballFits?'hidden':'visible';
    fitPanelContents(Math.floor(available));
  }
  const draft = el => normalize(el instanceof HTMLTextAreaElement ? el.value : (el?.innerText || ''));
  const sendLabel = /^(?:Send prompt|Send message|Send|发送|发送消息|发送提示词|发送提示|发送信息|提交消息|Submit prompt|Submit message)$/i;
  const stopLabel = /^(?:Stop generating|Stop streaming|Stop response|Stop responding|Stop|停止生成|停止响应|停止回答|停止回复|停止思考|停止推理|停止生成回答|Stop thinking|Stop reasoning|停止)$/i;
  const labelsOf = el => ['aria-label','title','data-tooltip-content'].map(a=>(el.getAttribute(a)||'').trim()).filter(Boolean);
  function generating() {
    // Only explicit generation controls in the native composer are stop signals.
    // Completed analysis viewers and historical streaming attributes are not.
    const forms = [...document.querySelectorAll('form')].filter(f=>isVisible(f) && (f.matches('[data-chatgpt-composer]') || f.contains(composer())));
    return forms.some(form=>[...form.querySelectorAll('button,[role="button"]')].some(el=>{
      if (!isVisible(el)) return false;
      const labels=labelsOf(el);
      if (labels.some(l=>/查看分析|查看思考|view analysis|show analysis|view reasoning|show reasoning/i.test(l))) return false;
      return el.matches('[data-testid="stop-button"],[data-composer-stop],[data-composer-stop-button]') || labels.some(l=>stopLabel.test(l));
    }));
  }
  function blocked(box) {
    // Unknown or changed composer structure: fail closed rather than click an unrelated button.
    const form = box?.closest('form');
    if (!form) return '未识别到对话输入表单';
    if (conflictingWindow(box)) return '存在预览、分栏或弹窗，等待关闭';
    const sel = '[data-testid*="attachment"],[data-testid*="file-preview"],[data-testid*="upload-progress"],button[aria-label*="Remove file"],button[aria-label*="Remove attachment"],button[aria-label*="移除附件"],button[aria-label*="删除附件"],input[type="file"],[data-composer-attachment],[data-composer-attachments] [data-attachment-id],[data-composer-file],[data-file-upload-progress],[data-upload-progress]';
    if ([...form.querySelectorAll(sel)].some(el => el.type === 'file' ? !!el.files?.length : isVisible(el))) return '存在附件或上传，等待人工处理';
    if ([...form.querySelectorAll('button,[role="button"]')].some(el=>isVisible(el)&&labelsOf(el).some(l=>/^(?:Remove|Delete) (?:file|attachment)|^(?:移除|删除)(?:文件|附件)/i.test(l)))) return '存在附件或上传，等待人工处理';
    return '';
  }
  function sendButton(box) {
    const form = box?.closest('form');
    if (!form) return null;
    const buttons = [...form.querySelectorAll('button,[role="button"]')].filter(el => {
      const labels=labelsOf(el);
      return isVisible(el) && !labels.some(label=>stopLabel.test(label)) &&
        (el.getAttribute('data-testid') === 'send-button' || labels.some(label=>sendLabel.test(label)));
    });
    // Do not guess from position, colour, voice icon or arbitrary type=submit.
    // A semantic send label or the known explicit send identifier is required.
    if (buttons.length !== 1) return null;
    const el = buttons[0];
    return el.disabled || el.getAttribute('aria-disabled') === 'true' ? null : el;
  }
  function render() {
    const active = S.mode === 'running' || S.mode === 'paused';
    for (const id of ['message','minutes','max','marker','immediate','timing']) $(id).disabled = active || S.busy;
    $('first').disabled = active || S.busy || !$('marker').checked;
    $('start').disabled = active || S.busy;
    $('pause').disabled = !active || S.busy || !!S.pending;
    $('pause').textContent = S.mode === 'paused' ? '继续' : '暂停';
    $('stop').disabled = !active && !S.busy;
    $('count').textContent = `${S.count} / ${active || S.count ? S.max : ($('max').value || 12)}`;
    const ms = S.mode === 'paused' ? S.remaining : S.due - Date.now();
    const sec = Math.max(0, Math.ceil(ms / 1000));
    $('clock').textContent = !active ? '--:--' : S.pending ? '确认中' : S.awaitingReply && (S.count===0 || S.timing==='reply' || ms<=0) ? '待回复' : `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;
    syncBubble();
  }
  function syncBubble() {
    const active=S.mode==='running'||S.mode==='paused';
    const bubble=$('bubble'), expanded=!$('panel').hidden;
    bubble.dataset.state=S.mode;
    bubble.setAttribute('aria-expanded',String(expanded));
    $('playIcon').toggleAttribute('hidden',expanded||active);
    $('stopIcon').toggleAttribute('hidden',expanded||!active);
    $('closeIcon').toggleAttribute('hidden',!expanded);
    const description=active?`${S.mode==='paused'?'已暂停':'运行中'} · ${S.count}/${S.max} · ${$('clock').textContent}`:'未启动';
    const action=expanded?'点击收起（不停止任务）':layoutBlocked?'右侧空间不足，请加宽窗口后展开':'点击展开';
    bubble.title=`${description} · ${action}`;
    bubble.setAttribute('aria-label',`自动继续助手：${description}，${action}`);
  }
  function stop(reason='已手动停止') {
    S.mode = 'idle'; S.epoch++; S.cleanSince=0; S.awaitingReply=false; S.startupReply=false; S.replyIdleSince=0; S.remountSince=0; S.scrollTarget=null;
    if (S.pending) { reason += '（上一条已点击发送，但未完成核验，请检查对话）'; S.pending=null; }
    say(reason); log(reason); render();
  }
  // Only strip trailing, structurally identifiable UI from the marker check.
  // Keep textOf() unchanged for message/response identity and send verification.
  const stopMarkerLine = /^(?:【任务完成】|【等待人工确认】)$/;
  const markerLines = text => text.split('\n').map(line=>line.trim().replace(/[^\S\r\n]+/g,' ')).filter(Boolean);
  const fileNameLabel = /^[^\r\n<>:：/\\!?！？。]{1,240}\.(?:zip|7z|rar|tar|gz|bz2|xz|pdf|docx?|xlsx?|pptx?|csv|tsv|txt|md|json|ya?ml|xml|html?|js|ts|py|sh|log|png|jpe?g|webp|svg|gif|mp[34]|wav|webm|cif|vasp|out)$/i;
  const viewerLabel = /^(?:查看分析|查看思考|查看推理|View analysis|Show analysis|View reasoning|Show reasoning)$/i;
  function markerTextScope(el) {
    return (el.matches('[data-chatgpt-assistant-response]') ? el.querySelector('[data-response-body]') : null) ||
      el.querySelector('[data-message-author-role], [data-message-content]') || el;
  }
  function trailingMarkerUI(el,scope) {
    for(let node=el; node && node!==scope; node=node.parentElement) {
      if(!node.matches('a,button,[role="button"],[role="link"],[data-file-card],[data-attachment-card],[data-download-card],[data-testid="file-card"],[data-testid="download-file"],[data-testid="attachment-card"]')) continue;
      const lines=markerLines(node.innerText || '');
      if(!lines.length) continue;
      const label=lines.join(' ');
      const semantic=labelsOf(node);
      // Never hide a quoted example or code block, or an inline hyperlink in prose.
      if(node.closest('pre,code,blockquote')) continue;
      if(semantic.some(x=>viewerLabel.test(x)) && (viewerLabel.test(label) || label==='</>')) return node;
      if(viewerLabel.test(label) && node.matches('button,[role="button"]')) return node;
      // Match a real file-style control, not a bare filename in a paragraph.
      // A download URI or attribute is stronger evidence; the filename-only
      // interactive fallback covers file cards implemented as buttons.
      const href=node.getAttribute('href') || '';
      const explicitDownload=node.hasAttribute('download') || /^sandbox:\/|^blob:|\/backend-api\/(?:files|estuary)\//i.test(href) ||
        /\.(?:zip|7z|rar|pdf|docx?|xlsx?|pptx?|csv|txt|md|json|js|py|png|jpe?g)(?:[?#].*)?$/i.test(href) ||
        semantic.some(x=>/^(?:Download(?: file)?(?:[: ]|$)|下载(?:文件)?(?:[:： ]|$))/i.test(x)) ||
        node.matches('[data-file-card],[data-attachment-card],[data-download-card],[data-testid="file-card"],[data-testid="download-file"],[data-testid="attachment-card"]');
      const fileLabel=lines.length===1 && fileNameLabel.test(label);
      if(!fileLabel && !(explicitDownload && lines.length===2 && fileNameLabel.test(lines[0]) && /^(?:下载|Download|\d+(?:\.\d+)?\s*(?:B|KB|MB|GB|KiB|MiB))$/i.test(lines[1]))) continue;
      // Ordinary links to file names are accepted only with explicit download
      // evidence; buttons may represent native generated-file cards.
      if(!explicitDownload && !node.matches('button,[role="button"]')) continue;
      // Reject inline controls accompanied by other prose in their immediate
      // paragraph. A standalone attachment on a separate line may be skipped.
      const paragraph=node.closest('p,li,td,th,h1,h2,h3,h4,h5,h6');
      if(paragraph && paragraph!==scope && markerLines(paragraph.innerText || '').join(' ')!==label) continue;
      return node;
    }
    return null;
  }
  function terminalStopMarker(el) {
    if(!el) return false;
    const scope=markerTextScope(el);
    const lines=markerLines(scope.innerText || scope.textContent || '');
    if(stopMarkerLine.test(lines.at(-1) || '')) return true;
    if(!lines.some(line=>stopMarkerLine.test(line))) return false;
    // Reverse DOM order: only remove UI whose text is truly at the end,
    // and only if all of its rendered lines match the actual text suffix.
    const walker=document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
    const tail=[];
    for(let node=walker.nextNode();node;node=walker.nextNode()) {
      if(!node.nodeValue.trim() || !isVisible(node.parentElement)) continue;
      const range=document.createRange();
      range.selectNodeContents(node);
      if(!range.getClientRects().length) continue;
      tail.push(node);
    }
    const removed=new Set();
    for(let i=tail.length-1;i>=0;i--) {
      const ui=trailingMarkerUI(tail[i].parentElement,scope);
      if(!ui) break;
      if(removed.has(ui)) continue;
      const uiLines=markerLines(ui.innerText || '');
      if(!uiLines.length || uiLines.length>lines.length ||
        !uiLines.every((line,j)=>line===lines[lines.length-uiLines.length+j])) break;
      lines.splice(lines.length-uiLines.length,uiLines.length);
      removed.add(ui);
    }
    return removed.size>0 && stopMarkerLine.test(lines.at(-1) || '');
  }
  function markerFound() {
    if (!S.marker || (S.count === 0 && !S.startupReply)) return false;
    return terminalStopMarker(replyForUser());
  }
  function start() {
    if (S.busy || S.mode !== 'idle') return;
    const user = turn('user'), assistant = turn('assistant');
    if (!isChat()) {say('未识别到独立对话网址，暂不启动。'+diagnostic());log(diagnostic());return;}
    // A user turn can already be present while the assistant's first token is
    // still pending. Bind that user; never bind an older reply as the new one.
    const activeGeneration=generating();
    if (!user || key(user)===null) {say('仍缺少可核验的用户消息，为防误发暂不启动。请使用详细诊断。'+diagnostic());log(diagnostic());return;}
    const startupReply=activeGeneration || !replyForUser(user);
    if (!assistant && !startupReply) {say('仍缺少可核验的助手消息，为防误发暂不启动。'+diagnostic());log(diagnostic());return;}
    if (!composer() && !activeGeneration) {say('未识别到唯一可编辑的对话表单输入框，暂不启动。'+diagnostic());log(diagnostic());return;}
    const timing=$('timing').value, min = Number($('minutes').value), max = Number($('max').value), msg = normalize($('message').value);
    if (!msg || !$('minutes').value.trim() || !Number.isInteger(min) || min<(timing==='fixed'?1:0) || min>1440 || !Number.isInteger(max) || max<1 || max>100) {say('请输入非空消息、'+(timing==='fixed'?'1':'0')+'–1440 分钟和 1–100 次的整数。');return;}
    const firstDelay=$('immediate').checked ? 0 : min*60000;
    Object.assign(S,{mode:'running',path:path(),message:msg,firstMessage:makeFirstMessage(msg,$('marker').checked && $('first').checked),interval:min*60000,timing,max,count:0,due:startupReply?0:Date.now()+firstDelay,remaining:0,marker:$('marker').checked,startupReply,firstDelay,lastUser:key(user),lastAssistant:null,awaitingReply:startupReply,previousAssistant:null,replyWaitSince:0,replyIdleSince:0,remountSince:0,scrollTarget:null,followResult:"未开始",pending:null,cleanSince:0,epoch:S.epoch+1});
    say(startupReply?'已提前启动，自动跟随当前回复，等待生成结束':$('immediate').checked?'已启动，确认页面空闲后发送首条消息':'已启动，等待首次发送');
    if(startupReply) {log('提前启动：当前回复不计入发送次数，回复结束后开始首次发送流程');followLatest();}log($('immediate').checked?'首条发送模式：立即（需通过安全检查）':'首条发送模式：等待设定间隔');log(timing==='fixed'?'发送模式：固定周期':'发送模式：回复后计时');log(user?'已绑定当前对话':'未显示用户消息，已绑定助手消息作为备用锚点');log(diagnostic());render();
  }
  function pause() {
    if (S.busy || S.pending) return;
    if (S.mode === 'running') {S.remaining=S.awaitingReply&&S.count===0?S.firstDelay:S.awaitingReply&&S.timing==='reply'?S.interval:Math.max(0,S.due-Date.now());S.mode='paused';S.cleanSince=0;S.replyWaitSince=0;S.replyIdleSince=0;S.remountSince=0;say(S.awaitingReply&&(S.count===0||S.timing==='reply')?'已暂停；回复确认后再开始计时':'已暂停，剩余计时已保留');}
    else if(S.mode === 'paused') {if(path()!==S.path || !historyMatches()){stop('对话内容或地址已改变，请重新启动');return;}S.due=S.awaitingReply&&(S.count===0||S.timing==='reply')?0:Date.now()+S.remaining;S.mode='running';say(S.awaitingReply?'已继续跟随本轮回复':'已继续计时');}
    render();
  }
  async function submit(box) {
    if (S.busy) return;
    S.busy=true; render();
    const epoch=S.epoch;
    const expected=nextMessage();
    let clicked=false, inserted=false;
    try {
      if (S.mode!=='running' || S.awaitingReply || path()!==S.path || generating() || blocked(box) || draft(box) || !historyMatches() || !replyAfterUser() || !modernIdle(box)) return;
      box.focus({preventScroll:true});
      if (box instanceof HTMLTextAreaElement) {
        Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(box,expected);
        box.dispatchEvent(new Event('input',{bubbles:true}));
      } else {
        // Native edit command lets the site's rich text editor observe the input.
        const selection=window.getSelection();
        const range=document.createRange();range.selectNodeContents(box);range.collapse(false);
        selection.removeAllRanges();selection.addRange(range);
        document.execCommand('insertText',false,expected);
      }
      inserted=true;
      await sleep(650);
      if(S.epoch!==epoch || S.mode!=='running') {log('已取消发送；若输入框存在脚本草稿，请手动检查');return;}
      const current=composer();
      if(path()!==S.path || current!==box || !historyMatches() || generating() || blocked(box) || comparable(draft(box))!==comparable(expected)) {stop('发送前状态发生变化；保留输入框内容，请人工检查');return;}
      const button=sendButton(box);
      if(!button){showDetail();stop('无法识别可用的发送按钮；已自动采集输入后结构。勾选显示日志 / 诊断后复制报告，并检查草稿。');return;}
      S.pending={old:S.lastUser,expected,box,assistantBefore:assistantSnapshot(replyForUser() || turn('assistant')),deadline:Date.now()+120000,sentAt:Date.now()};
      clicked=true;
      button.click();
      followLatest();
      say('已点击发送，正在核验新消息');log('点击发送，等待确认');
    } catch(err) {
      console.error('[GPT自动继续]',err);
      stop(clicked?'发送结果不确定，已停止，不会重试':inserted?'输入失败，已停止，请检查草稿':'发送失败，已停止');
    } finally {S.busy=false;S.cleanSince=0;render();}
  }
  async function tick() {
    if (!host.isConnected && document.body) document.body.appendChild(host);
    render();
    if(S.mode==='idle') return;
    if(path()!==S.path){stop('已切换对话，自动停止');return;}
    if(S.busy) return;
    if(conflictingWindow()) {S.cleanSince=0;S.replyWaitSince=0;S.replyIdleSince=0;S.remountSince=0;say('存在预览或弹窗，等待关闭后继续');return;}
    // Scroll before querying messages, allowing the site's virtualized thread to mount the latest turn.
    if(S.mode==='running' && (S.pending || S.awaitingReply)) followLatest();
    const user=turn('user'), current=key(user);
    if(S.pending){
      if(current && current!==S.pending.old){
        const confirmed=verifySentUser(user,S.pending);
        if(confirmed){
          S.lastUser=current; S.lastAssistant=null; S.previousAssistant=S.pending.assistantBefore; S.awaitingReply=true; S.replyWaitSince=0; S.replyIdleSince=0; S.remountSince=0; S.due=S.timing==='fixed'?S.pending.sentAt+S.interval:0; S.pending=null; S.count++; S.startupReply=false;
          log(`确认发送 ${S.count}/${S.max}${S.count===1 && S.firstMessage!==S.message?'（含首次约定）':''}${confirmed==='collapsed'?'（折叠预览＋新消息ID＋输入框清空）':''}`);
          say(S.timing==='fixed'?'发送已确认，跟随本轮回复；固定周期计时中':'发送已确认，跟随本轮回复；回复结束后开始计时');render();return;
        }
        say('已发现新消息，等待正文或折叠预览核验；不会重复发送');
      }
      if(Date.now()>S.pending.deadline){showDetail();stop(current && current!==S.pending.old?'新消息未能通过核验，已停止，不会自动重试；请检查对话':'无法确认发送成功，已停止，不会自动重试');}
      return;
    }
    if(!historyMatches()){
      // Virtualization can temporarily unmount the latest user node while scrolling.
      // Do not authorize a send during this grace period; fail closed if it persists.
      if(S.mode==='running' && S.awaitingReply){
        if(!S.remountSince) S.remountSince=Date.now();
        S.cleanSince=0;S.replyIdleSince=0;
        if(Date.now()-S.remountSince<10000){say('正在定位本轮用户消息，等待网页重新渲染');return;}
      }
      stop('检测到手动发送或消息结构变化，自动停止');return;
    }
    S.remountSince=0;
    if(S.mode==='paused') return;
    if(generating()){
      if(S.count===0 && !S.awaitingReply) {
        S.startupReply=true; S.awaitingReply=true; S.previousAssistant=null; S.due=0;
        log('首次发送前发现当前回复仍在生成；切换到提前启动等待状态');
        followLatest();
      }
      S.cleanSince=0;S.replyWaitSince=0;S.replyIdleSince=0;
      say(S.awaitingReply?'GPT 正在生成，自动跟随最新回复':'GPT 正在生成，等待回答结束');return;
    }
    if(S.awaitingReply){
      const box=composer();
      if(!box || !modernIdle(box) || blocked(box) || draft(box)) {S.cleanSince=0;S.replyWaitSince=0;S.replyIdleSince=0;say('等待本轮回复及输入框恢复空闲');return;}
      const evidence=freshReply(user,S.previousAssistant);
      if(!evidence.ok){
        S.cleanSince=0;S.replyIdleSince=0;
        if(!S.replyWaitSince) S.replyWaitSince=Date.now();
        say('等待本轮新的助手回复：'+evidence.reason);
        if(Date.now()-S.replyWaitSince>=120000){showDetail();stop('页面已空闲但无法核验新回复，已停止，不会自动重发');}
        return;
      }
      if(!S.replyIdleSince) S.replyIdleSince=Date.now();
      if(Date.now()-S.replyIdleSince<3000){say('已找到本轮回复，确认生成结束中');return;}
      const initial=S.count===0 && S.startupReply;
      S.awaitingReply=false;S.replyWaitSince=0;S.replyIdleSince=0;
      log((initial?'提前启动时等待的回复已结束：':'本轮回复已识别：')+evidence.reason);
      if(markerFound()){stop('检测到任务完成或人工确认标记');return;}
      if(S.count>=S.max){stop('已达到最大发送次数，本轮回复已结束');return;}
      if(initial) {
        S.due=Date.now()+S.firstDelay;
        S.cleanSince=0;
        log(S.firstDelay===0?'当前回复结束；等待安全检查后发送首条':'当前回复结束；开始首次发送倒计时');
      } else {
        if(S.timing==='reply') S.due=Date.now()+S.interval;
        S.cleanSince=0;log(S.timing==='fixed'?'本轮回复已结束，检查固定周期剩余时间':'本轮回复已结束，开始下一轮倒计时');
      }
    }
    if(!replyAfterUser()){S.cleanSince=0;say('等待最后一条用户消息对应的助手回复');return;}
    if(markerFound()){stop('检测到任务完成或人工确认标记');return;}
    if(Date.now()<S.due){S.cleanSince=0;say('等待下一次发送');return;}
    const box=composer();
    if(!box){S.cleanSince=0;say('等待可用输入框');return;}
    const reason=blocked(box);
    if(reason || draft(box)){S.cleanSince=0;say(reason || '输入框存在草稿，等待清空');return;}
    if(!modernIdle(box)){S.cleanSince=0;say('等待输入框恢复空闲（未识别到空闲语音按钮）');return;}
    // Require several seconds of continuously observed idle state before sending.
    if(!S.cleanSince) S.cleanSince=Date.now();
    if(Date.now()-S.cleanSince<3000){say('确认页面空闲中');return;}
    await submit(box);
  }
  // Diagnostic only: do not relax the send gates or read message text.
  const collected = {};
  function diagnosticDetail(picked = null) {
    const roots = [{root:document,label:'document'}];
    const visited = new Set([document]);
    let inaccessibleFrames=0, ownRoots=0;
    const add = (r,label) => { if(r && !visited.has(r) && roots.length<80){visited.add(r);roots.push({root:r,label});} };
    for(let i=0;i<roots.length;i++) {
      const {root:r,label}=roots[i];
      for(const el of r.querySelectorAll('*')) {
        if(el===host) {ownRoots++;continue;}
        if(el.shadowRoot) add(el.shadowRoot,label+'/shadow('+el.localName+')');
        if(el.localName==='iframe') {try {if(el.contentDocument) add(el.contentDocument,label+'/iframe');else inaccessibleFrames++;} catch {inaccessibleFrames++;}}
      }
    }
    const selectors=['#prompt-textarea','[contenteditable]','textarea','[role="textbox"]','form','[data-message-author-role]','[data-turn]','[data-testid^="conversation-turn-"]','[data-role="user"],[data-role="assistant"]','[data-author-role]','[data-testid="user-message"],[data-testid="assistant-message"]','button[data-testid="send-button"]','#composer-submit-button','button[data-testid="stop-button"]','[data-user-message-bubble]','[data-accepted-prompt-id]','[data-chatgpt-assistant-response]','[data-response-body]','form[data-chatgpt-composer]','[data-composer-markdown]','button[data-composer-voice-start]'];
    const clean = v => String(v||'').replace(/[0-9a-f]{8}-[0-9a-f-]{20,}/gi,'<id>').replace(/[A-Za-z0-9_-]{36,}/g,'<id>').slice(0,100);
    const describe = el => {
      const d={tag:el.localName};
      for(const attr of ['id','role','contenteditable','data-testid','data-turn','data-role','data-author-role','data-message-author-role','type','aria-disabled']) if(el.hasAttribute(attr)) d[attr]=clean(el.getAttribute(attr));
      d.editable=!!el.isContentEditable;d.disabled=!!el.disabled;d.readOnly=!!el.readOnly;
      try{const w=el.ownerDocument.defaultView; const cs=w.getComputedStyle(el);d.rects=el.getClientRects().length;d.display=cs.display;d.visibility=cs.visibility;}catch{d.visibility='unknown';}
      d.form=!!el.closest('form');
      const classes = [...el.classList].filter(x=>/^[A-Za-z0-9_:\-\[\]\/%.]{1,100}$/.test(x)).slice(0,16);
      if(classes.length)d.classes=classes.map(clean);
      const attrs=el.getAttributeNames().filter(a=>/^(?:data-|aria-)/.test(a)).slice(0,30);
      if(attrs.length)d.attributeNames=attrs;
      for(const attr of ['aria-label','title','data-tooltip-content']) {
        const v=(el.getAttribute(attr)||'').trim();
        if(!v)continue;
        // Record only recognized generic UI labels. Do not collect arbitrary accessible names.
        d[attr]=/^(?:(?:send|stop|voice|start|dictate|attach|add|upload|microphone|submit|copy|edit|read aloud|retry|regenerate)(?:[ a-z-]{0,40})|(?:发送|停止|语音|听写|添加|上传|附件|复制|编辑|朗读|重试|重新生成|用户消息|助手消息|你说|您说)(?:[\u4e00-\u9fa5 ]{0,12})|ChatGPT(?: said| 说)?|You said|User(?: message)?|Assistant(?: message)?)[:：]?$/i.test(v)?clean(v):'<present>';
      }
      return JSON.stringify(d);
    };
    const lines=['GPT AutoNext 1.4.6 diagnostic','routeRecognized='+isChat(),'readyState='+document.readyState,'accessibleRoots='+roots.length+' inaccessibleFrames='+inaccessibleFrames+' ownPanelExcluded='+ownRoots,'checks: '+diagnostic()];
    for(const {root:r,label} of roots) {
      lines.push('\nROOT '+label);
      for(const sel of selectors) {const nodes=[...r.querySelectorAll(sel)].filter(el=>el!==host);if(r===document||nodes.length)lines.push(sel+' = '+nodes.length);}
      const candidates=[...r.querySelectorAll('#prompt-textarea,[contenteditable],textarea,[role="textbox"]')];
      for(const el of candidates.slice(0,12))lines.push('editor '+describe(el));
      const msgNodes=[...r.querySelectorAll('[data-message-author-role],[data-turn],[data-testid^="conversation-turn-"],[data-role="user"],[data-role="assistant"],[data-author-role],[data-user-message-bubble],[data-chatgpt-assistant-response]')];
      for(const el of msgNodes.slice(-4))lines.push('turn '+describe(el));
    }
    const u=turn('user'), reply=replyForUser(u), snap=assistantSnapshot(reply);
    lines.push('\nREPLY STATE (no message contents or IDs)', 'awaitingReply='+S.awaitingReply,
      'followLatest='+S.followResult, 'replyAfterUser='+!!reply, 'assistantIdCount='+(snap?.ids.size||0),
      'previousAssistantIdCount='+(S.previousAssistant?.ids?.size||0),
      'replyEvidence='+(S.awaitingReply?freshReply(u,S.previousAssistant).reason:'not waiting'));
    const box=composer();
    lines.push('\nFORM CONTROLS (labels/structure only; draft content excluded)');
    if(box) {
      lines.push('composer='+describe(box));
      lines.push('draftPresent='+Boolean(draft(box))+' sendRecognized='+Boolean(sendButton(box))+' generatingRecognized='+generating());
      for(const el of box.closest('form').querySelectorAll('button,[role="button"],input[type="submit"]'))lines.push('control '+describe(el));
    }
    lines.push('\nSEMANTIC MESSAGE CANDIDATES');
    for(const el of [...document.querySelectorAll('article,[role="article"],[role="group"][aria-label],main h1,main h2,main h3,main h4,main h5,main h6')].slice(-25))lines.push('candidate '+describe(el));
    if(picked) {const {kind,elements}=picked;collected[kind]=elements.filter(x=>x&&x.nodeType===1).slice(0,15).map(describe);}
    for(const [kind,rows] of Object.entries(collected))lines.push('\n'+kind,...rows);

    return lines.join('\n');
  }
  function showDetail(picked=null) {
    $('diagArea').hidden=false;
    try {$('diagReport').value=diagnosticDetail(picked);$('diagHint').textContent='已生成报告，可复制。';}
    catch(e){$('diagReport').value='诊断异常：'+String(e?.name||'Error');$('diagHint').textContent='诊断未完成。';}
    queueLayout();
  }
  let pickCleanup=null;
  $('detailDiag').addEventListener('click',()=>{showDetail();queueLayout();});
  $('closeDiag').addEventListener('click',()=>{$('diagArea').hidden=true;queueLayout();});
  $('previewDetails').addEventListener('toggle',()=>{queueLayout();});
  $('copyDiag').addEventListener('click',async()=>{const el=$('diagReport');try{await navigator.clipboard.writeText(el.value);$('diagHint').textContent='已复制报告。';}catch{el.focus();el.select();$('diagHint').textContent='请按 Ctrl+C 复制选中的报告。';}});
  function pick(kind,tip) {
    if(pickCleanup)pickCleanup();
    $('diagHint').textContent='请在 30 秒内'+tip;
    let timer;const cleanup=()=>{document.removeEventListener('pointerdown',capture,true);clearTimeout(timer);pickCleanup=null;};
    const capture=e=>{const p=e.composedPath();if(p.includes(host))return;cleanup();showDetail({kind,elements:p});};
    pickCleanup=cleanup;document.addEventListener('pointerdown',capture,true);timer=setTimeout(()=>{cleanup();$('diagHint').textContent='定位超时，请重试。';},30000);
  }
  $('pickComposer').addEventListener('click',()=>pick('CLICKED INPUT PATH','点击 GPT 原生输入框。'));
  $('pickUser').addEventListener('click',()=>pick('CLICKED USER MESSAGE PATH','点击自己此前发出的消息正文。'));
  $('pickAssistant').addEventListener('click',()=>pick('CLICKED ASSISTANT MESSAGE PATH','点击 GPT 此前回答的正文。'));
  $('captureButtons').addEventListener('click',()=>{
    const box=composer();
    if(!box||!draft(box)){$('diagHint').textContent='请先在 GPT 输入框手动输入测试文字，不要发送，再点击此按钮。';return;}
    const snapshot=diagnosticDetail();
    const section=snapshot.split('\nFORM CONTROLS')[1]?.split('\nSEMANTIC MESSAGE CANDIDATES')[0] || '';
    collected['CAPTURED CONTROLS WITH DRAFT']=section.trim().split('\n');
    showDetail();$('diagHint').textContent='已采集输入后按钮结构。请复制报告，并手动清除测试草稿。';
  });
  $('diagnose').addEventListener('click',()=>{const result=diagnostic();say(result);log(result);});
  $('start').addEventListener('click',start);
  $('pause').addEventListener('click',pause);
  $('stop').addEventListener('click',()=>stop());
  function togglePanel(open) { if(open && conflictingWindow()) {applyConflictState(true);return;} $('panel').hidden=!open; updateLayout(); }
  $('collapse').addEventListener('click',()=>{togglePanel(false);$('bubble').focus({preventScroll:true});});
  $('bubble').addEventListener('click',()=>togglePanel($('panel').hidden));
  $('showDiagnostics').addEventListener('change',()=>{$('diagnosticBox').hidden=!$('showDiagnostics').checked;queueLayout();});
  $('timing').addEventListener('change',()=>{const fixed=$('timing').value==='fixed';$('minutes').min=fixed?'1':'0';if(fixed && $('minutes').value==='0') $('minutes').value='1';queueLayout();});
  $('max').addEventListener('input',render);
  $('message').addEventListener('input',updatePreview);
  $('first').addEventListener('change',updatePreview);
  $('marker').addEventListener('change',()=>{updatePreview();render();});
  updatePreview();
  // Pause requests are not accepted mid-insertion; stop always cancels before the final click if possible.
  window.addEventListener('pagehide',()=>{if(S.mode!=='idle')stop('页面已离开');});
  setInterval(()=>{tick().catch(err=>{console.error('[GPT自动继续]',err);stop('页面检查异常，已停止');});},1000);
  window.addEventListener('resize',queueLayout);
  window.visualViewport?.addEventListener('resize',queueLayout);
  window.addEventListener('scroll',queueLayout,true);
  const conflictObserver=new MutationObserver(records=>{
    if(records.some(r=>r.target!==host && (r.type==='childList' || ['open','aria-modal','aria-hidden','data-state','role','inert'].includes(r.attributeName)))) queueLayout();
  });
  conflictObserver.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open','aria-modal','aria-hidden','data-state','role','inert']});
  setInterval(queueLayout, 750);
  updateLayout();
  render();
})();
