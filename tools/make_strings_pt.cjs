// Generates company/company_AttackShark/strings_pt.json: pt-BR corrections merged by the app
// over its built-in Portuguese dictionary (strings_json_pt). Only changed keys are written.
// Usage: node make_strings_pt.cjs <resources\app dir>
"use strict";
const fs = require("fs"), path = require("path");
const app = process.argv[2];
const D = path.join(app, "dist", "js");
const load = (f) => { const s = fs.readFileSync(path.join(D, f), "utf8"); const m = s.match(/^(?:const|var|let)\s+(\w+)\s*=\s*/); return Function("return (" + s.slice(m[0].length, s.lastIndexOf(";export")) + ")")(); };
const cn = load("cb749253.js"), pt = load("35f23b4a.js");

// 1) Explicit fixes (Portugal terms, machine-translation errors, missing keys).
const fixes = {
  "保存": "Salvar",
  "麦克风开关": "Mutar / ativar microfone",
  "登录": "Entrar",
  "请登录": "Entrar", // login dialog title: fixed 72px box, "Faça login" was cut to "Faça"
  "提示": "Aviso",
  "播放器": "Player de mídia",
  "fn锁定": "Bloqueio do Fn",
  "灯光": "Iluminação",
  "灯光设置": "Configurações de iluminação",
  "社区分享": "Comunidade",
  "特殊按键": "Teclas especiais",
  "系统按键": "Tecla do sistema",
  "按键": "Tecla",
  "按键已修改": "Tecla modificada",
  "按键已禁用": "Tecla desativada",
  "按下事件": "Evento de pressionamento",
  "建议删除该按键的按下事件": "Recomenda-se excluir o evento de pressionamento desta tecla",
  "当前绑定项": "Item vinculado atual",
  "登出失败": "Falha ao sair da conta",
  "轴体类型": "Tipo de switch",
  "磁轴设置": "Configurações dos switches magnéticos",
  "AI 正在生成灯效，您可以先关闭弹窗进行其他操作，待灯效生成完毕后，驱动会弹窗提示您。": "A IA está gerando o efeito de iluminação. Você pode fechar esta janela; o driver avisará quando estiver pronto.",
  "AI正在构思中...": "A IA está pensando…",
  "切换开关文本2": "Há dois modos ao clicar no botão: com o pressionamento longo ativado, o acionamento é contínuo; com o clique rápido ativado, o acionamento é consecutivo.",
  "带": " ",
  "灯光编辑": "Editar iluminação",
  "LightLaser": "Laser",
  "AI助手": "Assistente de IA",
  "AI": "IA",
  "AI工具": "Ferramentas de IA",
  "AI助手快来试试吧": "Assistente de IA: experimente!",
  "AI实用工具": "Utilitários de IA",
  "AI聊天": "Chat com IA",
  "恢复按键": "Redefinir tecla",
  "组合键最多可选择3个字符": "*Tecla combinada: máx. 3 caracteres",
};

// 2) Rule-based: magnetic switch names/descriptions use "switch" in pt-BR, not "eixo"/"interruptor".
//    Keep real axes (mouse X/Y axis, axis synchronization) untouched.
const keepAxis = new Set(["X轴", "Y轴", "轴同步"]);
const out = {};
for (const k of Object.keys(cn)) {
  let v = fixes[k] ?? pt[k];
  if (v === undefined) continue;
  if (/轴/.test(k) && !keepAxis.has(k) && !(k in fixes)) {
    v = v.replace(/\bEixos?\s+[Mm]agnéticos?\b/g, "Switch magnético")
         .replace(/\b[Ee]ixos?\b/g, (m) => (m[0] === "E" ? "Switch" : "switch"))
         .replace(/\binterruptor(es)?\b/g, (m, pl) => (pl ? "switches" : "switch"))
         .replace(/\bInterruptor(es)?\b/g, (m, pl) => (pl ? "Switches" : "Switch"))
         .replace(/8 Présents/g, "8 Tesouros");
  }
  if (v !== pt[k]) out[k] = v;
}
// 3) Vendor bug: the AI panel looks these keys up WITH spaces, but the dictionaries store them
//    without spaces, so the raw Chinese key is shown. Provide the spaced keys directly.
//    Placeholder is built as: t("给") + " " + company + " " + t("品牌设备 AI 助手发送消息").
Object.assign(out, {
  "品牌设备 AI 助手发送消息": "(assistente de IA): digite sua mensagem",
  "内容由 AI 生成无法确保真实准确仅供参考": "Conteúdo gerado por IA; pode conter imprecisões. Use apenas como referência.",
});

const file = path.join(app, "company", "company_AttackShark", "strings_pt.json");
fs.writeFileSync(file, JSON.stringify(out, null, 2), "utf8");
console.log(`wrote ${Object.keys(out).length} pt-BR overrides -> ${file}`);
for (const [k, v] of Object.entries(out)) console.log(`  ${k.replace(/\n/g, "⏎").slice(0, 26)}  =>  ${String(v).replace(/\n/g, "⏎").slice(0, 100)}`);
