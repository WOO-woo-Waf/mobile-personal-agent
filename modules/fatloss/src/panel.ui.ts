import type { ComposeDslContext, ComposeNode } from '@operit/compose-dsl';
import { calculateBudget } from './budget.js';
import { today, open as openNative } from './tools.js';

const fields = [
  ['expenditure', '预估全天消耗', '2400'],
  ['intake', '今日已摄入（不含拟用餐）', '1500'],
  ['minDeficit', '目标缺口下限', '300'],
  ['maxDeficit', '目标缺口上限', '500'],
  ['planned', '拟用餐热量', '500'],
] as const;

type Field = typeof fields[number][0];
type Inputs = Record<Field, string>;

function estimate(inputs: Inputs): string {
  const values = {} as Record<Field, number>;
  for (const [key, label] of fields) {
    const raw = inputs[key].trim();
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || !Number.isFinite(Number(raw))) {
      return `请在「${label}」填写非负数字。`;
    }
    values[key] = Number(raw);
  }

  try {
    const { remainingLow, remainingHigh, estimatedDeficit, status } = calculateBudget(values);
    const range = remainingHigh < 0
      ? `当前摄入已超过目标上限 ${-remainingHigh} 千卡。`
      : `餐前剩余预算  ${Math.max(0, remainingLow)} 至 ${remainingHigh} 千卡`;
    const balance = estimatedDeficit < 0
      ? `餐后预计盈余 ${-estimatedDeficit} 千卡`
      : `餐后预计缺口 ${estimatedDeficit} 千卡`;
    const verdict = { within: '在目标范围内', above: '缺口高于目标', below: '缺口低于目标' };
    return `${range}\n${balance}，${verdict[status]}。`;
  } catch (error) {
    return error instanceof Error ? error.message : '请检查热量和目标缺口范围。';
  }
}

export default function Screen(ctx: ComposeDslContext): ComposeNode {
  const { UI } = ctx;
  const colors = ctx.MaterialTheme.colorScheme;
  const [inputs, setInputs] = ctx.useState<Inputs>('inputs', {
    expenditure: '', intake: '', minDeficit: '', maxDeficit: '', planned: '',
  });
  const [result, setResult] = ctx.useState('result', '');
  const [todaySnapshot, setTodaySnapshot] = ctx.useState('todaySnapshot', '点击刷新，从手机账本读取今天的记录。');
  const [phoneStatus, setPhoneStatus] = ctx.useState('phoneStatus', '');

  const refreshToday = () => {
    try {
      const value = today() as Record<string, unknown>;
      const s = value.snapshot as Record<string, unknown> | undefined;
      if (s) {
        const show = (key: string) => s[key] == null ? '—' : String(s[key]);
        const targets = s.minDeficit == null ? '未设置' : show('minDeficit')+'–'+show('maxDeficit')+' 千卡';
        const last = Array.isArray(s.entries) ? s.entries.slice(-3).map(e => e.name+'  ·  '+e.grams+' 克  ·  '+e.kcal+' 千卡').join('\n') : '';
        setTodaySnapshot((s.trial?'演示账本  ·  ':'个人账本  ·  ')+s.date+'\n摄入  '+show('intake')+' 千卡    预计消耗  '+show('expenditure')+' 千卡\n步数  '+show('steps')+'    缺口目标  '+targets+'\n'+(value.reply || '')+(last?'\n\n最近记录\n'+last:''));
      } else setTodaySnapshot(String(value.error || '未收到当天账本。'));
      setPhoneStatus(value.success === false || value.ok === false ? String(value.error ?? '读取失败') : '手机端已刷新');
    } catch (error) {
      setPhoneStatus(error instanceof Error ? error.message : '手机端读取失败');
    }
  };
  const openMode = (mode: string) => {
    try {
      const response = openNative({ mode });
      setPhoneStatus(response.success === false ? String(response.error ?? '打开失败') : `已请求打开${mode}`);
    } catch (error) {
      setPhoneStatus(error instanceof Error ? error.message : '无法打开手机端页面');
    }
  };

  return UI.LazyColumn({ fillMaxSize: true, padding: 16, spacing: 12 }, [
    UI.Text({ text: '减脂助手', style: 'headlineMedium' }),
    UI.Text({ text: '今日面板', style: 'titleMedium' }),
    UI.Button({ text: '刷新今日数据', fillMaxWidth: true, onClick: refreshToday }),
    UI.Card({ fillMaxWidth: true, containerColor: colors.surfaceVariant },
      UI.Text({ padding: 16, text: todaySnapshot, style: 'bodySmall', color: colors.onSurfaceVariant })),
    UI.Text({ text: phoneStatus, style: 'bodySmall', color: colors.onSurfaceVariant }),
    UI.Button({ text: '打开拍照', fillMaxWidth: true, onClick: () => openMode('camera') }),
    UI.Button({ text: '从相册识别', fillMaxWidth: true, onClick: () => openMode('gallery') }),
    UI.Button({ text: '打开聊天', fillMaxWidth: true, onClick: () => openMode('chat') }),
    UI.Button({ text: '打开趋势', fillMaxWidth: true, onClick: () => openMode('trends') }),
    UI.Text({ text: '晚餐试算', style: 'titleMedium' }),
    UI.Text({
      text: '热量单位为千卡。仅供试算，不入账。',
      style: 'bodyMedium',
      color: colors.onSurfaceVariant,
    }),
    UI.Button({
      text: '填入示例',
      onClick: () => {
        const sample = {} as Inputs;
        for (const [key, , value] of fields) sample[key] = value;
        setInputs(sample);
        setResult('');
      },
    }),
    ...fields.map(([key, label]) => UI.TextField({
      label,
      value: inputs[key],
      singleLine: true,
      fillMaxWidth: true,
      onValueChange: (value) => {
        setInputs({ ...inputs, [key]: value });
        setResult('');
      },
    })),
    UI.Button({
      text: '试算晚餐',
      fillMaxWidth: true,
      onClick: () => setResult(estimate(inputs)),
    }),
    UI.Card({ fillMaxWidth: true, containerColor: colors.surfaceVariant },
      UI.Text({
        padding: 16,
        text: result || '填写五项数值后，查看剩余预算和餐后缺口。',
        style: 'bodyLarge',
        color: colors.onSurfaceVariant,
      })
    ),
  ]);
}
