// Execute the compiled CommonJS modules with a small in-memory view adapter.
// The same checks run under Node or as a standalone QuickJS script on the test device.
const fs = require('node:fs');
const path = require('node:path');
const base = path.join(__dirname, '../../artifacts/work/fatloss/dist');
const modules = ['budget.js', 'tools.js', 'main.js', 'panel.ui.js'].map(file =>
  JSON.stringify('./' + file) + ': function(exports,require){\nvar log = function(){throw Error("reserved log")}; var update = function(){throw Error("reserved update")};\n' +
  fs.readFileSync(path.join(base, file), 'utf8') + '\n}').join(',\n');

async function check(registry) {
  const loaded = {};
  function load(name) {
    if (!loaded[name]) {
      loaded[name] = {};
      registry[name](loaded[name], load);
    }
    return loaded[name];
  }
  let passed = 0;
  function verify(ok, message) {
    if (!ok) throw Error(message);
    passed++;
  }
  const tools = load('./tools.js');
  const {preview_budget, preview_label} = tools;
  const day = {expenditure: 2400, intake: 1500, minDeficit: 300, maxDeficit: 500, planned: 500};
  const meal = preview_budget(day);
  verify(meal.success && !meal.saved && meal.remainingLow === 400 &&
    meal.remainingHigh === 600 && meal.estimatedDeficit === 400 && meal.status === 'within', 'budget');
  for (const [planned, expected] of [[400, 'within'], [600, 'within'], [399, 'above'], [601, 'below']]) {
    verify(preview_budget({...day, planned}).status === expected, 'inclusive goal boundary');
  }
  verify(preview_budget({...day, planned: '500'}).estimatedDeficit === 400, 'string arguments');
  verify(preview_budget({...day, intake: 2550}).estimatedDeficit === -650, 'surplus');
  for (const bad of [{minDeficit: 700}, {expenditure: 0}, {planned: ''}, {intake: null},
    {intake: -10}, {intake: NaN}, {maxDeficit: 2400}]) {
    verify(!preview_budget({...day, ...bad}).success, 'invalid input must fail');
  }
  const label = {energy: 630, unit: 'kJ', basis: 100, basisUnit: 'g', amount: 100, amountUnit: 'g'};
  verify(preview_label(label).displayKcal === 151, 'egg label');
  verify(preview_label({...label, unit: 'kcal', energy: 60, amount: 125,
    amountUnit: 'ml', basisUnit: 'ml'}).displayKcal === 75, 'half carton');
  verify(!preview_label({...label, amountUnit: 'ml'}).success, 'mixed dimensions');
  verify(!preview_label({...label, basis: 0}).success, 'empty basis');
  let actionCalls = [];
  let launched;
  globalThis.Java = {
    getApplicationContext() {
      return {
        getContentResolver() { return { call(method, uri, action, args, extras) {
          if (method !== 'call') throw Error('unexpected Java method ' + method);
          actionCalls.push({uri: String(uri), action, args: JSON.parse(args), extras});
          return {getString(key) { return JSON.stringify({ok: true, action, snapshot: {date: 'today',intake:900}}); }};
        }}; },
        startActivity(intent) { launched = intent; },
      };
    },
    type(name) {
      if (name === 'android.net.Uri') return {parse: value => value};
      if (name === 'android.content.Intent') return function() {
        return {setClassName(pkg, cls) { this.component = [pkg, cls]; return this; },
          putExtra(key, value) { (this.extras ||= {})[key] = value; return this; },
          addFlags(flags) { this.flags = flags; return this; }};
      };
      throw Error('unexpected Java type ' + name);
    },
  };
  verify(tools.today().success && actionCalls.at(-1).action === 'today', 'today bridge');
  verify(tools.week().success && actionCalls.at(-1).action === 'week', 'week bridge');
  verify(!tools.log({name:'晚餐',kcal:420}).success && actionCalls.at(-1).action === 'week', 'incomplete meal never writes');
  const logged = tools.log({name:'晚餐',kcal:420,grams:250,count:1,request_id:'r1'});
  verify(logged.success && actionCalls.at(-1).action === 'log' && actionCalls.at(-1).args.grams === 250, 'confirmed meal bridge');
  verify(!tools.update({id:'x'}).success && actionCalls.at(-1).action === 'log', 'update requires a correction');
  verify(tools.update({id:'x',kcal:300}).success && actionCalls.at(-1).args.id === 'x', 'update bridge');
  verify(tools.undo().success && actionCalls.at(-1).action === 'undo', 'undo bridge');
  verify(tools.activity({steps:7000}).success && actionCalls.at(-1).action === 'activity', 'activity bridge');
  verify(tools.body({weightKg:68}).success && actionCalls.at(-1).action === 'body', 'body bridge');
  verify(tools.goal({minDeficit:300,maxDeficit:500}).success && actionCalls.at(-1).action === 'goal', 'goal bridge');
  verify(!tools.goal({minDeficit:500,maxDeficit:300}).success, 'goal range');
  verify(tools.lookup({name:'米饭',grams:100}).saved === false && actionCalls.at(-1).action === 'lookup', 'lookup preview');
  verify(tools.open({mode:'camera'}).opened && launched.component[0] === 'com.personal.bridge' && launched.extras.mode === 'camera', 'explicit app intent');
  verify(!tools.open({mode:'unknown'}).success, 'open mode validation');
  let panel, nav;
  globalThis.Icons = {Book: 'Book'};
  globalThis.ToolPkg = {
    registerUiRoute(spec) { panel = spec; },
    registerNavigationEntry(spec) { nav = spec; },
  };
  load('./main.js').registerToolPkg();
  verify(nav.route === panel.route && panel.runtime === 'compose_dsl', 'navigation');
  const state = {};
  const ctx = {
    MaterialTheme: {colorScheme: {}},
    useState(key, value) {
      if (!(key in state)) state[key] = value;
      return [state[key], v => { state[key] = v; }];
    },
    async callTool(name, params) {
      if (name === 'meal_preview:today') return {success:true,snapshot:{date:'today',intake:900}};
      if (name === 'meal_preview:open') return {success:true,mode:params.mode};
      throw Error('unexpected tool ' + name);
    },
    UI: Object.fromEntries(['Card','Text','TextField','LazyColumn','Button'].map(kind =>
      [kind, (props, children) => ({kind, props, children})])),
  };
  async function click(label) {
    await panel.screen(ctx).children.find(x => x.kind === 'Button' && x.props.text === label).props.onClick();
  }
  await click('刷新今日数据');
  verify(state.todaySnapshot.includes('900') && state.phoneStatus === '手机端已刷新', 'today panel refresh');
  await click('打开拍照');
  verify(state.phoneStatus.includes('camera'), 'camera button');
  await click('填入示例');
  await click('试算晚餐');
  verify(state.result.includes('400 至 600') && state.result.includes('缺口 400'), 'panel');
  panel.screen(ctx).children.find(x => x.kind === 'TextField').props.onValueChange('2200');
  verify(state.result === '', 'discard stale preview');
  click('试算晚餐');
  verify(state.result.includes('缺口 200'), 'panel refresh');
  console.log(JSON.stringify({passed, meal, label: preview_label(label), mobileActions: actionCalls.length, view: 'test-adapter'}));
}

const body = '(async () => await (' + check.toString() + ')({\n' + modules + '\n}))();\n';
if (process.argv.includes('--quickjs')) {
  fs.writeFileSync(path.resolve(base, '../../phone-check.js'), body, 'utf8');
} else {
  require('node:vm').runInNewContext(body, {console, Promise}, {timeout: 5000});
}
