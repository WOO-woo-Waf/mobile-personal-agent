/* METADATA
{
  "name": "meal_preview",
  "display_name": {"zh": "热量试算", "en": "Meal preview"},
  "description": {"zh":"减脂助手。热量饮食记录和健康工具的准确名称为 meal_preview:today 查今日、meal_preview:week 看趋势、meal_preview:update 按 grams 改克数、meal_preview:undo 撤销、meal_preview:log 记餐、meal_preview:body 体重体脂、meal_preview:activity 步数和消耗、meal_preview:goal 设缺口范围、meal_preview:open 打开相机。试算不保存。","en":"Food and fitness diary. Use meal_preview:update to revise amounts and meal_preview:undo to undo."},
  "enabledByDefault": true,
  "category": "Life",
  "tools": [
    {
      "name": "preview_budget",
      "description": {"zh": "按全天总消耗预估本餐预算和餐后缺口，均以千卡计。不可把步数、活动消耗或截至当前的消耗当作全天总消耗。结果为试算，禁止声称入账。", "en": "Preview the meal budget with projected full-day expenditure in kcal. Never save."},
      "parameters": [
        {"name":"expenditure","type":"number","required":true,"description":{"zh":"预计全天总消耗，已含活动"}},
        {"name":"intake","type":"number","required":true,"description":{"zh":"实际已摄入，不含本次拟用餐"}},
        {"name":"minDeficit","type":"number","required":true,"description":{"zh":"用户指定的缺口下限"}},
        {"name":"maxDeficit","type":"number","required":true,"description":{"zh":"用户指定的缺口上限"}},
        {"name":"planned","type":"number","required":true,"description":{"zh":"本次准备吃的热量"}}
      ]
    },
    {
      "name": "preview_label",
      "description": {"zh":"按已读出的实物标签和总食用量换算千卡。每份需有明确份量。克与毫升不可直接混用。仅试算，不保存。","en":"Scale a nutrition label to the consumed amount in the same unit."},
      "parameters": [
        {"name":"energy","type":"number","required":true,"description":{"zh":"标签标出的能量数值"}},
        {"name":"unit","type":"string","required":true,"description":{"zh":"能量单位 kJ 或 kcal"}},
        {"name":"basis","type":"number","required":true,"description":{"zh":"标签每份对应的基准数量，例如每100克填100"}},
        {"name":"basisUnit","type":"string","required":true,"description":{"zh":"基准单位 g、ml 或 serving"}},
        {"name":"amount","type":"number","required":true,"description":{"zh":"总食用数量，不是包装的总重量"}},
        {"name":"amountUnit","type":"string","required":true,"description":{"zh":"食用单位 g、ml 或 serving，需与基准相同"}}
      ]
    },
    {"name":"today","description":{"zh":"读取手机端今日减脂快照。只读，不写入。","en":"Read today's health snapshot from the Android app."},"parameters":[]},
    {"name":"week","description":{"zh":"读取手机端近一周数据。只读，不写入。","en":"Read the recent weekly health data."},"parameters":[]},
    {"name":"log","description":{"zh":"记录明确已经吃完的一餐。只有用户明确表示实吃，且餐名、热量 kcal、克重 grams 均齐全时才调用；计划餐或估算缺字段不得入账。可选 request_id 用于幂等。","en":"Log a meal only after the user confirms it was eaten and provides its name, kcal, and grams. Never log a planned meal or incomplete estimate."},"parameters":[{"name":"name","type":"string","required":true,"description":{"zh":"已实吃餐食名称"}},{"name":"kcal","type":"number","required":true,"description":{"zh":"实际摄入热量，千卡"}},{"name":"grams","type":"number","required":true,"description":{"zh":"实际食用克重"}},{"name":"count","type":"number","required":false,"description":{"zh":"份数（可选）"}},{"name":"request_id","type":"string","required":false,"description":{"zh":"幂等请求标识（可选）"}}]},
    {"name":"update","description":{"zh":"修正最近一餐或指定 id 的已记录餐食。仅提交用户明确给出的修正字段；至少提供 name、grams、kcal 之一。","en":"Correct a previously logged meal using only explicitly supplied fields."},"parameters":[{"name":"id","type":"string","required":false,"description":{"zh":"餐食记录 id，省略时修改最近一餐"}},{"name":"name","type":"string","required":false,"description":{"zh":"修正名称"}},{"name":"grams","type":"number","required":false,"description":{"zh":"修正克重"}},{"name":"kcal","type":"number","required":false,"description":{"zh":"修正千卡"}}]},
    {"name":"undo","description":{"zh":"撤销最近一餐记录；调用前应确认用户明确要求撤销。","en":"Undo the latest meal log after explicit user confirmation."},"parameters":[]},
    {"name":"activity","description":{"zh":"记录用户明确提供的步数或活动消耗数据。","en":"Record explicitly provided activity values."},"parameters":[{"name":"steps","type":"number","required":false,"description":{"zh":"步数"}},{"name":"expenditure","type":"number","required":false,"description":{"zh":"全天总消耗 kcal"}},{"name":"activeKcal","type":"number","required":false,"description":{"zh":"活动消耗 kcal"}}]},
    {"name":"body","description":{"zh":"记录用户明确提供的身体数据。","en":"Record explicitly provided body metrics."},"parameters":[{"name":"weightKg","type":"number","required":false,"description":{"zh":"体重 kg"}},{"name":"bodyFat","type":"number","required":false,"description":{"zh":"体脂率百分数"}}]},
    {"name":"goal","description":{"zh":"更新用户明确要求的每日热量缺口范围。","en":"Update the explicitly requested daily deficit range."},"parameters":[{"name":"minDeficit","type":"number","required":true,"description":{"zh":"目标缺口下限 kcal"}},{"name":"maxDeficit","type":"number","required":true,"description":{"zh":"目标缺口上限 kcal"}}]},
    {"name":"lookup","description":{"zh":"查询指定食物和克重的热量预览，不入账。","en":"Preview a food estimate without logging it."},"parameters":[{"name":"name","type":"string","required":true,"description":{"zh":"食物名称"}},{"name":"grams","type":"number","required":true,"description":{"zh":"食用克重"}}]},
    {"name":"open","description":{"zh":"打开减脂助手安卓应用的拍照、相册、今日、聊天或趋势页面。","en":"Open a specific page in the Android fat loss app."},"parameters":[{"name":"mode","type":"string","required":true,"description":{"zh":"camera、gallery、today、chat 或 trends"}}]}
  ]
}
*/
import { calculateBudget } from './budget.js';

// Operit can pass parameter values as text. Empty, missing or mixed values are not zero.
function numeric(value: unknown, field: string): number {
  if (typeof value === 'string' && /^\d+(?:\.\d+)?$/.test(value.trim())) value = Number(value);
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error('请确认' + field + '的数值。');
  }
  return value;
}

type Args = Record<string, unknown>;
function requiredText(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`请提供${field}。`);
  return value.trim();
}
function nonEmptyArgs(p: Args, keys: string[]): Args {
  const out: Args = {};
  for (const key of keys) if (p[key] !== undefined && p[key] !== null && p[key] !== '') out[key] = p[key];
  if (!Object.keys(out).length) throw new Error('请至少提供一个要更新的数据项。');
  return out;
}
function bridge(action: string, params: Args = {}) {
  try {
    const context = Java.getApplicationContext();
    const uri = Java.type('android.net.Uri').parse('content://com.personal.bridge.health');
    // The Java bridge reserves proxy.call for explicit method dispatch.
    const resolver = context.getContentResolver();
    const call = () => resolver.call('call', uri, action, JSON.stringify(params), null);
    let bundle;
    try { bundle = call(); }
    catch (e) {
      // MagicOS can withhold a provider after upgrade. Only retry when the
      // provider did not resolve at all. A failed write must never be replayed.
      if (!String(e).includes('Unknown authority com.personal.bridge.health')) throw e;
      const IntentClass = Java.type('android.content.Intent');
      const i = new IntentClass();
      i.setClassName('com.personal.bridge', 'com.personal.bridge.StartActivity');
      i.addFlags(0x10000000);
      context.startActivity(i);
      Java.type('java.lang.Thread').sleep(500);
      bundle = call();
    }
    const raw = bundle && bundle.getString('json');
    if (!raw) return { success: false, action, error: '手机端未返回 JSON 数据。' };
    const result = JSON.parse(String(raw)) as Record<string, unknown>;
    return { success: result.ok === true, ...result,
      operations: '支持 meal_preview:today, week, log(name,grams,kcal), update(grams 可选 id，不传 kcal 自动换算), undo, goal(minDeficit,maxDeficit), activity(steps,expenditure,activeKcal), body(weightKg,bodyFat), lookup, open。只在用户要求时修改。' };
  } catch (error) {
    return { success: false, action, error: String(error).slice(0,250) };
  }
}
function preview(calculate: () => object) {
  try {
    return { success: true, saved: false, unit: 'kcal', ...calculate() };
  } catch (error) {
    return { success: false, saved: false, error: error instanceof Error ? error.message : '数据不完整' };
  }
}
function validated<T>(run: () => T) {
  try { return run(); }
  catch (error) { return { success: false, error: error instanceof Error ? error.message : '数据不完整' }; }
}

export function preview_budget(p: Args) {
  return preview(() => calculateBudget({
    expenditure: numeric(p.expenditure, '全天消耗'),
    intake: numeric(p.intake, '已摄入'),
    minDeficit: numeric(p.minDeficit, '缺口下限'),
    maxDeficit: numeric(p.maxDeficit, '缺口上限'),
    planned: numeric(p.planned, '计划摄入'),
  }));
}

export function preview_label(p: Args) {
  return preview(() => {
    const energy = numeric(p.energy, '标签能量');
    const basis = numeric(p.basis, '标签基准量');
    const amount = numeric(p.amount, '食用量');
    if (!basis || !amount) throw new Error('请填写大于零的计量基准和食用量。');
    if (p.unit !== 'kJ' && p.unit !== 'kcal') throw new Error('能量单位需为 kJ 或 kcal。');
    if (!['g', 'ml', 'serving'].some(u => p.basisUnit === u && p.amountUnit === u)) {
      throw new Error('请确认标签基准量和实吃量的单位一致，克和毫升不能直接换算。');
    }
    const kcal = (energy / (p.unit === 'kJ' ? 4.184 : 1)) * (amount / basis);
    if (!Number.isSafeInteger(Math.round(kcal * 1000))) throw new Error('请核对标签数值。');
    return { kcal, displayKcal: Math.round(kcal) };
  });
}

export function today() { return bridge('today', {}); }
export function week() { return bridge('week', {}); }
// Operit prepends var log/update to every module. The implementation names
// must differ, otherwise CommonJS exports its progress callbacks instead.
export { recordMeal as log, reviseMeal as update };
function recordMeal(p: Args) {
  return validated(() => {
    const name = requiredText(p.name, '餐食名称');
    const kcal = numeric(p.kcal, '实际热量');
    const grams = numeric(p.grams, '实际克重');
    if (!kcal || !grams) throw new Error('实际热量和克重必须大于零。');
    const params: Args = { name, kcal, grams };
    if (p.count !== undefined) params.count = numeric(p.count, '份数');
    if (p.request_id !== undefined) params.request_id = requiredText(p.request_id, '请求标识');
    return bridge('log', params);
  });
}
function reviseMeal(p: Args) {
  return validated(() => {
    const params = nonEmptyArgs(p, ['id', 'name', 'grams', 'kcal']);
    if (!['name', 'grams', 'kcal'].some(key => params[key] !== undefined)) throw new Error('请提供要修正的名称、克重或热量。');
    if (params.name !== undefined) params.name = requiredText(params.name, '餐食名称');
    for (const key of ['grams', 'kcal']) if (params[key] !== undefined) params[key] = numeric(params[key], key);
    return bridge('update', params);
  });
}
export function undo() { return bridge('undo', {}); }
export function activity(p: Args) { return validated(() => bridge('activity', nonEmptyArgs(p, ['steps', 'expenditure', 'activeKcal']))); }
export function body(p: Args) { return validated(() => bridge('body', nonEmptyArgs(p, ['weightKg', 'bodyFat']))); }
export function goal(p: Args) {
  return validated(() => {
    const minDeficit = numeric(p.minDeficit, '缺口下限');
    const maxDeficit = numeric(p.maxDeficit, '缺口上限');
    if (minDeficit > maxDeficit) throw new Error('缺口下限不能高于上限。');
    return bridge('goal', { minDeficit, maxDeficit });
  });
}
export function lookup(p: Args) {
  return validated(() => {
    const name = requiredText(p.name, '食物名称');
    const grams = numeric(p.grams, '克重');
    if (!grams) throw new Error('克重必须大于零。');
    return { ...bridge('lookup', { name, grams }), saved: false };
  });
}
export function open(p: Args) {
  const mode = requiredText(p.mode, '页面模式');
  if (!['camera', 'gallery', 'today', 'chat', 'trends'].includes(mode)) return { success: false, error: '页面模式仅支持 camera、gallery、today、chat、trends。' };
  try {
    const context = Java.getApplicationContext();
    const IntentClass = Java.type('android.content.Intent');
    const intent = new IntentClass();
    intent.setClassName('com.personal.bridge', 'com.personal.bridge.MainActivity');
    intent.putExtra('mode', mode);
    intent.addFlags(0x10000000);
    context.startActivity(intent);
    return { success: true, mode, opened: true };
  } catch (error) {
    return { success: false, mode, error: error instanceof Error ? error.message : '无法打开手机端应用。' };
  }
}
