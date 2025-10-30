(function(){
  const FINISH_MULTIPLIERS = { basic:0.9, standard:1, premium:1.25, luxury:1.6 };
  const DEFAULTS = { margin:0.21, contingency:0, taxRate:0, regionIndex:1, finishLevel:'standard', regionPreset:'merced' };
  const REGION_PRESETS = { merced:{label:'Merced area',index:0.92}, la:{label:'Los Angeles area',index:1.15}, monterey:{label:'Monterey area',index:1.08}, bay:{label:'Bay area',index:1.28} };
  const BATHROOM_COSTS = { demo:800, haulAway:350, plumbingRough:1800, electricalRough:1200, drywallPaint:1200, waterproofing:750, flooring:{tile:18,lvp:8}, shower:{insert:3200, customTile:95, glassDoor:1200, niche:250, bench:450}, tub:{alcoveInsert:2600, freestanding:4200}, vanity:{base:900, perInch:22, top:45, sink:220}, toilet:450, lighting:250, fan:380, accessories:280 };
  const KITCHEN_COSTS = { demo:1800, haulAway:650, cabinets:260, countertops:75, backsplash:28, flooring:12, plumbingRough:2200, electricalRough:2600, appliancesHookup:900, islandElectrical:900, lightingEach:275 };
  const FLOORING_COSTS = { lvp:7.5, engineeredHardwood:14, tile:18, carpet:6, demoAndPrep:2.5 };
  const PAINTING_COSTS = { interiorWalls:1.8, ceilings:0.6, trimDoors:2.8 };
  const OPENING_COSTS = { window:900, patioDoor:2900, entryDoor:2100 };
  const fmtMoney = n => (n||0).toLocaleString(undefined,{style:'currency',currency:'USD',maximumFractionDigits:0});
  const pct = n => `${Math.round((n||0)*100)}%`;
  const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch{}};
  const load=(k,f)=>{try{const r=localStorage.getItem(k);return r?JSON.parse(r):f;}catch{return f;}};

  function addCET(base,cfg){const cont=base*(cfg.contingency??DEFAULTS.contingency);const sbm=base+cont;const m=sbm*(cfg.margin??DEFAULTS.margin);const sm=sbm+m;const tax=sm*(cfg.taxRate??DEFAULTS.taxRate);return {contingency:cont,margin:m,tax,total:sm+tax};}
  function estimateBathroom(cfg){const c=BATHROOM_COSTS,finish=FINISH_MULTIPLIERS[cfg.finishLevel]??1,region=cfg.regionIndex||1,area=Math.max(35,cfg.length*cfg.width);const lines=[];lines.push(['Demo & haul-away',(c.demo+c.haulAway)*region]);if(cfg.relocatePlumbing)lines.push(['Plumbing rough-in changes',c.plumbingRough*region]);if(cfg.relocateElectrical)lines.push(['Electrical rough-in changes',c.electricalRough*region]);const floorRate=cfg.flooringType==='tile'?c.flooring.tile:c.flooring.lvp;lines.push([`Flooring (${String(cfg.flooringType).toUpperCase()} ${Math.round(area)} sqft)`,area*floorRate*region]);if(cfg.showerType==='insert'){lines.push(['Shower insert system',c.shower.insert*region]);}else{const w=cfg.showerWidth||60,d=cfg.showerDepth||36,h=cfg.showerHeight||84;const wallSqft=Math.max(50,((w+2*d)*h)/144);const panSqft=(w*d)/144;const tileSqft=wallSqft*1.05+panSqft;lines.push([`Custom tile shower (~${Math.round(tileSqft)} sqft)`,tileSqft*c.shower.customTile*region]);if(cfg.showerGlass)lines.push(['Glass door/enclosure',c.shower.glassDoor*region]);if(cfg.showerNiche)lines.push(['Built-in niche',c.shower.niche*region]);if(cfg.showerBench)lines.push(['Shower bench',c.shower.bench*region]);}if(cfg.includeTub){lines.push([cfg.tubType==='freestanding'?'Freestanding tub':'Alcove tub',(cfg.tubType==='freestanding'?c.tub.freestanding:c.tub.alcoveInsert)*region]);}const vanityIn=Math.max(36,cfg.vanityWidth);const vanityCost=c.vanity.base+Math.max(0,vanityIn-36)*c.vanity.perInch;const topCost=vanityIn*c.vanity.top;const sinks=(cfg.sinks||0)*c.vanity.sink;lines.push([`Vanity ${vanityIn}" + top`,(vanityCost+topCost+sinks)*region]);if(cfg.toilet)lines.push(['Toilet',c.toilet*region]);if(cfg.fan)lines.push(['Ventilation fan',c.fan*region]);if(cfg.lightingQty)lines.push([`${cfg.lightingQty} × Lighting`,cfg.lightingQty*c.lighting*region]);if(cfg.accessories)lines.push(['Accessories & mirrors',c.accessories*region]);lines.push(['Waterproofing & finish work',c.waterproofing*region]);const adj=lines.map(([l,cst])=>[l,cst*finish]);const base=adj.reduce((s,[,v])=>s+v,0);const cet=addCET(base,cfg);return {lines:adj,materialsAndLabor:base,...cet};}
  function estimateKitchen(cfg){const c=KITCHEN_COSTS,finish=FINISH_MULTIPLIERS[cfg.finishLevel]??1,region=cfg.regionIndex||1;const li=Math.max(120,cfg.cabinetInches),csq=Math.max(40,cfg.counterSqft),bsq=Math.max(20,cfg.backsplashSqft),fsq=Math.max(120,cfg.floorSqft);const L=[];L.push(['Demo & haul-away',(c.demo+c.haulAway)*region]);L.push([`Cabinetry (${li}" li)`,li*c.cabinets*region]);L.push([`Countertops (${csq} sqft)`,csq*c.countertops*region]);L.push([`Backsplash (${bsq} sqft)`,bsq*c.backsplash*region]);L.push([`Flooring (${fsq} sqft)`,fsq*c.flooring*region]);if(cfg.islandElectrical)L.push(['Island electrical',c.islandElectrical*region]);if(cfg.appliancesHookup)L.push(['Appliance set & hookups',c.appliancesHookup*region]);if(cfg.relocatePlumbing)L.push(['Plumbing rough-in changes',c.plumbingRough*region]);if(cfg.relocateElectrical)L.push(['Electrical rough-in changes',c.electricalRough*region]);if(cfg.lightingQty)L.push([`${cfg.lightingQty} × Lighting`,cfg.lightingQty*c.lightingEach*region]);const adj=L.map(([l,v])=>[l,v*finish]);const base=adj.reduce((s,[,v])=>s+v,0);const cet=addCET(base,cfg);return {lines:adj,materialsAndLabor:base,...cet};}
  function estimateFlooring(cfg){const c=FLOORING_COSTS,region=cfg.regionIndex||1,rate=(c)[cfg.material]??c.lvp,demo=c.demoAndPrep;const base=cfg.areaSqft*(rate+demo)*region;const cet=addCET(base,cfg);return {lines:[[`Flooring (${cfg.material} ${cfg.areaSqft} sqft)`,cfg.areaSqft*rate*region],['Demo & prep',cfg.areaSqft*demo*region]],materialsAndLabor:base,...cet};}
  function estimatePainting(cfg){const c=PAINTING_COSTS,region=cfg.regionIndex||1;const walls=cfg.areaSqft*c.interiorWalls*region;const ceilings=cfg.paintCeilings?cfg.areaSqft*c.ceilings*region:0;const base=walls+ceilings;const cet=addCET(base,cfg);return {lines:[[`Walls (${cfg.areaSqft} sqft)`,walls],...(cfg.paintCeilings?[[`Ceilings (${cfg.areaSqft} sqft)`,ceilings]]:[])],materialsAndLabor:base,...cet};}
  function estimateOpenings(cfg){const c=OPENING_COSTS,region=cfg.regionIndex||1;const w=(cfg.windows||0)*c.window*region,p=(cfg.patioDoors||0)*c.patioDoor*region,e=(cfg.entryDoors||0)*c.entryDoor*region;const base=w+p+e;const cet=addCET(base,cfg);const lines=[...(cfg.windows?[[`${cfg.windows} × Windows`,w]]:[]),...(cfg.patioDoors?[[`${cfg.patioDoors} × Patio doors`,p]]:[]),...(cfg.entryDoors?[[`${cfg.entryDoors} × Entry doors`,e]]:[])];return {lines,materialsAndLabor:base,...cet};}

  const app=document.getElementById('app');
  app.innerHTML = '<div class="container">\
  <div class="header print-hidden">\
    <div class="title">🏠 Home Remodel Estimator</div>\
    <div style="display:flex;gap:8px;">\
      <button id="btn-copy" class="btn secondary">Copy Snapshot</button>\
      <button id="btn-print" class="btn">Print / PDF</button>\
    </div>\
  </div>\
  <div class="card print-hidden"><div class="content grid grid-4">\
    <div><div class="label">Company</div><input id="company" class="input" placeholder="Your company"/></div>\
    <div><div class="label">Client</div><input id="client" class="input" placeholder="Client name"/></div>\
    <div class="grid-span-2"><div class="label">Project address</div><input id="address" class="input" placeholder="Address"/></div>\
    <div class="grid-span-4"><div class="label">Notes (shown on print)</div><textarea id="notes" class="textarea" rows="2"></textarea></div>\
  </div></div>\
  <div class="grid" style="grid-template-columns: 1fr 360px; gap:16px;">\
    <div class="grid">\
      <div class="card print-hidden"><div class="content grid grid-4">\
        <div><div class="label">Finish level</div><select id="finish" class="select"><option value="basic">Basic</option><option value="standard">Standard</option><option value="premium">Premium</option><option value="luxury">Luxury</option></select></div>\
        <div><div class="label">Region</div><select id="regionPreset" class="select"></select><div class="small" id="regionIndexLabel">Cost index 1.00×</div></div>\
        <div><div class="label">Contingency</div><input id="contingency" type="range" min="0" max="0.25" step="0.01" class="input"><div class="small" id="contingencyPct"></div></div>\
        <div><div class="label">Margin</div><input id="margin" type="range" min="0" max="0.6" step="0.01" class="input"><div class="small" id="marginPct"></div></div>\
        <div class="grid-span-2"><div class="label">Sales tax rate</div><input id="taxRate" type="range" min="0" max="0.12" step="0.005" class="input"><div class="small" id="taxPct"></div></div>\
      </div></div>\
      <div class="card print-hidden"><div class="content">\
        <div class="tabs">\
          <button data-tab="bath" class="tab-btn active">Bathroom</button>\
          <button data-tab="kitchen" class="tab-btn">Kitchen</button>\
          <button data-tab="flooring" class="tab-btn">Flooring</button>\
          <button data-tab="painting" class="tab-btn">Painting</button>\
          <button data-tab="openings" class="tab-btn">Windows/Doors</button>\
        </div>\
        <div id="tab-bath" class="tab-panel">\
          <div class="grid grid-4">\
            <div><div class="label">Room length (ft)</div><input id="bath-length" type="number" class="input"></div>\
            <div><div class="label">Room width (ft)</div><input id="bath-width" type="number" class="input"></div>\
            <div><div class="label">Flooring type</div><select id="bath-floor" class="select"><option value="tile">Tile</option><option value="lvp">LVP</option></select></div>\
            <div><div class="label">Shower type</div><select id="bath-showerType" class="select"><option value="custom">Custom tile</option><option value="insert">Insert</option></select></div>\
            <div class="custom-only"><div class="label">Shower width (in)</div><input id="shower-width" type="number" class="input"></div>\
            <div class="custom-only"><div class="label">Shower depth (in)</div><input id="shower-depth" type="number" class="input"></div>\
            <div class="custom-only"><div class="label">Shower height (in)</div><input id="shower-height" type="number" class="input"></div>\
            <label class="checkbox custom-only"><input id="shower-glass" type="checkbox"> Glass door</label>\
            <label class="checkbox custom-only"><input id="shower-niche" type="checkbox"> Shower niche</label>\
            <label class="checkbox custom-only"><input id="shower-bench" type="checkbox"> Shower bench</label>\
            <label class="checkbox"><input id="include-tub" type="checkbox"> Include tub</label>\
            <div id="tub-type-wrap" class="hidden"><div class="label">Tub type</div><select id="tub-type" class="select"><option value="alcoveInsert">Alcove insert</option><option value="freestanding">Freestanding</option></select></div>\
            <div><div class="label">Vanity width (in)</div><input id="vanity-width" type="number" class="input"></div>\
            <div><div class="label"># of sinks</div><input id="bath-sinks" type="number" class="input" min="0"></div>\
            <div><div class="label">Lighting qty</div><input id="bath-lighting" type="number" class="input" min="0"></div>\
            <label class="checkbox"><input id="bath-toilet" type="checkbox"> Include toilet</label>\
            <label class="checkbox"><input id="bath-fan" type="checkbox"> Vent fan</label>\
            <label class="checkbox"><input id="bath-accessories" type="checkbox"> Accessories/mirrors</label>\
            <label class="checkbox"><input id="bath-plumb" type="checkbox"> Relocate plumbing</label>\
            <label class="checkbox"><input id="bath-elec" type="checkbox"> Relocate electrical</label>\
          </div>\
        </div>\
        <div id="tab-kitchen" class="tab-panel hidden">\
          <div class="grid grid-4">\
            <div><div class="label">Cabinet linear inches</div><input id="kit-li" type="number" class="input"></div>\
            <div><div class="label">Countertops sqft</div><input id="kit-counter" type="number" class="input"></div>\
            <div><div class="label">Backsplash sqft</div><input id="kit-backsplash" type="number" class="input"></div>\
            <div><div class="label">Flooring sqft</div><input id="kit-floor" type="number" class="input"></div>\
            <label class="checkbox"><input id="kit-island" type="checkbox"> Island electrical</label>\
            <label class="checkbox"><input id="kit-appliances" type="checkbox"> Appliance hookups</label>\
            <div><div class="label">Lighting qty</div><input id="kit-lighting" type="number" class="input" min="0"></div>\
            <label class="checkbox"><input id="kit-plumb" type="checkbox"> Relocate plumbing</label>\
            <label class="checkbox"><input id="kit-elec" type="checkbox"> Relocate electrical</label>\
          </div>\
        </div>\
        <div id="tab-flooring" class="tab-panel hidden">\
          <div class="grid grid-4">\
            <div><div class="label">Material</div><select id="floor-material" class="select"><option value="lvp">LVP</option><option value="engineeredHardwood">Engineered hardwood</option><option value="tile">Tile</option><option value="carpet">Carpet</option></select></div>\
            <div><div class="label">Area sqft</div><input id="floor-area" type="number" class="input"></div>\
          </div>\
        </div>\
        <div id="tab-painting" class="tab-panel hidden">\
          <div class="grid grid-4">\
            <div><div class="label">Area sqft</div><input id="paint-area" type="number" class="input"></div>\
            <label class="checkbox"><input id="paint-ceilings" type="checkbox"> Include ceilings</label>\
          </div>\
        </div>\
        <div id="tab-openings" class="tab-panel hidden">\
          <div class="grid grid-4">\
            <div><div class="label">Windows</div><input id="open-windows" type="number" class="input" min="0"></div>\
            <div><div class="label">Patio doors</div><input id="open-patio" type="number" class="input" min="0"></div>\
            <div><div class="label">Entry doors</div><input id="open-entry" type="number" class="input" min="0"></div>\
          </div>\
        </div>\
      </div></div>\
    </div>\
    <div>\
      <div class="card sticky"><div class="content">\
        <div class="small">Active job type: <b id="active-tab">bathroom</b></div>\
        <div id="lines"></div>\
        <div class="divider"></div>\
        <div class="row"><span>Materials & Labor</span><b id="ml">$0</b></div>\
        <div class="row"><span>Contingency</span><b id="cont">$0</b></div>\
        <div class="row"><span>Margin</span><b id="mar">$0</b></div>\
        <div class="row" id="taxRow"><span>Tax</span><b id="tax">$0</b></div>\
        <div class="divider"></div>\
        <div class="row" style="font-size:16px"><span>Estimated Total</span><b id="total">$0</b></div>\
        <div class="divider"></div>\
        <div class="small">Finish multiplier: <b id="finish-mult">1.00×</b></div>\
        <div class="small">Region index: <b id="region-idx">1.00×</b></div>\
        <div class="small">Contingency: <b id="cont-pct">0%</b></div>\
        <div class="small">Margin: <b id="mar-pct">21%</b></div>\
        <div class="small">Tax: <b id="tax-pct">0%</b></div>\
      </div></div>\
      <div class="print-only" style="margin-top:16px;">\
        <h2 id="print-title">Estimate</h2>\
        <div id="print-meta" class="small"></div>\
      </div>\
    </div>\
  </div>\
</div>';

  const $=id=>document.getElementById(id);
  const set=(id,val)=>{const el=$(id);if(!el)return;if(el.type==='checkbox'){el.checked=!!val;}else{el.value=(val??'');}};

  const state={
    finishLevel:load('finishLevel',DEFAULTS.finishLevel),
    regionPreset:load('regionPreset',DEFAULTS.regionPreset),
    regionIndex:load('regionIndex',DEFAULTS.regionIndex),
    contingency:load('contingency',DEFAULTS.contingency),
    margin:load('margin',DEFAULTS.margin),
    taxRate:load('taxRate',DEFAULTS.taxRate),
    companyName:load('companyName','Marvulli Remodeling'),
    clientName:load('clientName',''),
    projectAddress:load('projectAddress',''),
    notes:load('notes','This estimate is a non-binding budgetary quote based on visible conditions. Final pricing subject to detailed scope, selections, and site verification.'),
    activeTab:'bath',
    bathCfg:load('bathCfg',{length:8,width:6,flooringType:'tile',showerType:'custom',showerWidth:60,showerDepth:36,showerHeight:84,showerGlass:true,showerNiche:true,showerBench:false,includeTub:false,tubType:'alcoveInsert',vanityWidth:60,sinks:2,toilet:1,lightingQty:2,fan:1,accessories:true,relocatePlumbing:false,relocateElectrical:false}),
    kitCfg:load('kitCfg',{cabinetInches:180,counterSqft:60,backsplashSqft:40,floorSqft:180,islandElectrical:true,appliancesHookup:true,relocatePlumbing:false,relocateElectrical:false,lightingQty:6}),
    floorCfg:load('floorCfg',{material:'lvp',areaSqft:600}),
    paintCfg:load('paintCfg',{areaSqft:1500,paintCeilings:false}),
    openCfg:load('openCfg',{windows:6,patioDoors:0,entryDoors:1}),
  };

  const regionSel=$('regionPreset');
  regionSel.innerHTML = Object.entries(REGION_PRESETS).map(([k,v])=>`<option value="${k}">${v.label}</option>`).join('');

  set('finish',state.finishLevel);
  set('regionPreset',state.regionPreset);
  $('regionIndexLabel').textContent=`Cost index ${Number(state.regionIndex).toFixed(2)}×`;
  set('contingency',state.contingency);
  set('margin',state.margin);
  set('taxRate',state.taxRate);
  $('contingencyPct').textContent=pct(state.contingency);
  $('marginPct').textContent=pct(state.margin);
  $('taxPct').textContent=pct(state.taxRate);
  $('finish-mult').textContent=(FINISH_MULTIPLIERS[state.finishLevel]||1).toFixed(2)+'×';
  $('region-idx').textContent=Number(state.regionIndex).toFixed(2)+'×';
  $('cont-pct').textContent=pct(state.contingency);
  $('mar-pct').textContent=pct(state.margin);
  $('tax-pct').textContent=pct(state.taxRate);

  set('company',state.companyName);
  set('client',state.clientName);
  set('address',state.projectAddress);
  set('notes',state.notes);

  set('bath-length',state.bathCfg.length);
  set('bath-width',state.bathCfg.width);
  set('bath-floor',state.bathCfg.flooringType);
  set('bath-showerType',state.bathCfg.showerType);
  set('shower-width',state.bathCfg.showerWidth);
  set('shower-depth',state.bathCfg.showerDepth);
  set('shower-height',state.bathCfg.showerHeight);
  set('shower-glass',state.bathCfg.showerGlass);
  set('shower-niche',state.bathCfg.showerNiche);
  set('shower-bench',state.bathCfg.showerBench);
  set('include-tub',state.bathCfg.includeTub);
  set('tub-type',state.bathCfg.tubType);
  set('vanity-width',state.bathCfg.vanityWidth);
  set('bath-sinks',state.bathCfg.sinks);
  set('bath-lighting',state.bathCfg.lightingQty);
  set('bath-toilet',!!state.bathCfg.toilet);
  set('bath-fan',!!state.bathCfg.fan);
  set('bath-accessories',!!state.bathCfg.accessories);
  set('bath-plumb',state.bathCfg.relocatePlumbing);
  set('bath-elec',state.bathCfg.relocateElectrical);

  set('kit-li',state.kitCfg.cabinetInches);
  set('kit-counter',state.kitCfg.counterSqft);
  set('kit-backsplash',state.kitCfg.backsplashSqft);
  set('kit-floor',state.kitCfg.floorSqft);
  set('kit-island',state.kitCfg.islandElectrical);
  set('kit-appliances',state.kitCfg.appliancesHookup);
  set('kit-lighting',state.kitCfg.lightingQty);
  set('kit-plumb',state.kitCfg.relocatePlumbing);
  set('kit-elec',state.kitCfg.relocateElectrical);

  set('floor-material',state.floorCfg.material);
  set('floor-area',state.floorCfg.areaSqft);

  set('paint-area',state.paintCfg.areaSqft);
  set('paint-ceilings',state.paintCfg.paintCeilings);

  set('open-windows',state.openCfg.windows);
  set('open-patio',state.openCfg.patioDoors);
  set('open-entry',state.openCfg.entryDoors);

  function updateRegionFromPreset(){const p=REGION_PRESETS[state.regionPreset];state.regionIndex=p?p.index:1;$('regionIndexLabel').textContent=`Cost index ${state.regionIndex.toFixed(2)}×`;$('region-idx').textContent=`${state.regionIndex.toFixed(2)}×`;save('regionPreset',state.regionPreset);save('regionIndex',state.regionIndex);}
  function readGlobals(){state.finishLevel=$('finish').value;state.regionPreset=$('regionPreset').value;updateRegionFromPreset();state.contingency=Number($('contingency').value||0);state.margin=Number($('margin').value||0);state.taxRate=Number($('taxRate').value||0);$('contingencyPct').textContent=pct(state.contingency);$('marginPct').textContent=pct(state.margin);$('taxPct').textContent=pct(state.taxRate);$('finish-mult').textContent=(FINISH_MULTIPLIERS[state.finishLevel]||1).toFixed(2)+'×';$('cont-pct').textContent=pct(state.contingency);$('mar-pct').textContent=pct(state.margin);$('tax-pct').textContent=pct(state.taxRate);save('finishLevel',state.finishLevel);save('contingency',state.contingency);save('margin',state.margin);save('taxRate',state.taxRate);}
  function readMeta(){state.companyName=$('company').value||'';state.clientName=$('client').value||'';state.projectAddress=$('address').value||'';state.notes=$('notes').value||'';save('companyName',state.companyName);save('clientName',state.clientName);save('projectAddress',state.projectAddress);save('notes',state.notes);}
  function readBath(){const s=state.bathCfg;s.length=Number($('bath-length').value||0);s.width=Number($('bath-width').value||0);s.flooringType=$('bath-floor').value;s.showerType=$('bath-showerType').value;s.showerWidth=Number($('shower-width').value||0);s.showerDepth=Number($('shower-depth').value||0);s.showerHeight=Number($('shower-height').value||0);s.showerGlass=$('shower-glass').checked;s.showerNiche=$('shower-niche').checked;s.showerBench=$('shower-bench').checked;s.includeTub=$('include-tub').checked;$('tub-type-wrap').classList.toggle('hidden',!s.includeTub);s.tubType=$('tub-type').value;s.vanityWidth=Number($('vanity-width').value||0);s.sinks=Number($('bath-sinks').value||0);s.lightingQty=Number($('bath-lighting').value||0);s.toilet=$('bath-toilet').checked?1:0;s.fan=$('bath-fan').checked?1:0;s.accessories=$('bath-accessories').checked;s.relocatePlumbing=$('bath-plumb').checked;s.relocateElectrical=$('bath-elec').checked;save('bathCfg',s);}
  function readKitchen(){const s=state.kitCfg;s.cabinetInches=Number($('kit-li').value||0);s.counterSqft=Number($('kit-counter').value||0);s.backsplashSqft=Number($('kit-backsplash').value||0);s.floorSqft=Number($('kit-floor').value||0);s.islandElectrical=$('kit-island').checked;s.appliancesHookup=$('kit-appliances').checked;s.lightingQty=Number($('kit-lighting').value||0);s.relocatePlumbing=$('kit-plumb').checked;s.relocateElectrical=$('kit-elec').checked;save('kitCfg',s);}
  function readFlooring(){const s=state.floorCfg;s.material=$('floor-material').value;s.areaSqft=Number($('floor-area').value||0);save('floorCfg',s);}
  function readPainting(){const s=state.paintCfg;s.areaSqft=Number($('paint-area').value||0);s.paintCeilings=$('paint-ceilings').checked;save('paintCfg',s);}
  function readOpenings(){const s=state.openCfg;s.windows=Number($('open-windows').value||0);s.patioDoors=Number($('open-patio').value||0);s.entryDoors=Number($('open-entry').value||0);save('openCfg',s);}
  function estimateActive(){const shared={finishLevel:state.finishLevel,regionIndex:state.regionIndex,contingency:state.contingency,margin:state.margin,taxRate:state.taxRate};if(state.activeTab==='bath')return estimateBathroom({...state.bathCfg,...shared});if(state.activeTab==='kitchen')return estimateKitchen({...state.kitCfg,...shared});if(state.activeTab==='flooring')return estimateFlooring({...state.floorCfg,...shared});if(state.activeTab==='painting')return estimatePainting({...state.paintCfg,...shared});return estimateOpenings({...state.openCfg,...shared});}
  function renderLines(lines){$('lines').innerHTML=lines.map(([l,v])=>`<div class="row"><span>${l}</span><b>${fmtMoney(v)}</b></div>`).join('');}
  function renderTotals(est){$('ml').textContent=fmtMoney(est.materialsAndLabor);$('cont').textContent=fmtMoney(est.contingency);$('mar').textContent=fmtMoney(est.margin);$('tax').textContent=fmtMoney(est.tax);$('total').textContent=fmtMoney(est.total);$('taxRow').style.display=(state.taxRate>0)?'flex':'none';}
  function refresh(){readGlobals();readMeta();if(state.activeTab==='bath')readBath();if(state.activeTab==='kitchen')readKitchen();if(state.activeTab==='flooring')readFlooring();if(state.activeTab==='painting')readPainting();if(state.activeTab==='openings')readOpenings();const est=estimateActive();renderLines(est.lines);renderTotals(est);$('active-tab').textContent=state.activeTab;document.querySelectorAll('.custom-only').forEach(el=>{el.classList.toggle('hidden',!(state.activeTab==='bath'&&state.bathCfg.showerType==='custom'));});}
  document.querySelectorAll('input,select,textarea').forEach(el=>{el.addEventListener('input',refresh);el.addEventListener('change',refresh);});
  document.querySelectorAll('.tab-btn').forEach(btn=>{btn.addEventListener('click',()=>{document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));btn.classList.add('active');const tab=btn.getAttribute('data-tab');state.activeTab=tab==='bath'?'bath':tab==='kitchen'?'kitchen':tab==='flooring'?'flooring':tab==='painting'?'painting':'openings';document.querySelectorAll('.tab-panel').forEach(p=>p.classList.add('hidden'));document.getElementById('tab-'+state.activeTab).classList.remove('hidden');refresh();});});
  document.getElementById('btn-copy').addEventListener('click',()=>{const text=JSON.stringify({finishLevel:state.finishLevel,regionPreset:state.regionPreset,regionIndex:state.regionIndex,contingency:state.contingency,margin:state.margin,taxRate:state.taxRate,companyName:state.companyName,clientName:state.clientName,projectAddress:state.projectAddress,notes:state.notes,bathCfg:state.bathCfg,kitCfg:state.kitCfg,floorCfg:state.floorCfg,paintCfg:state.paintCfg,openCfg:state.openCfg,activeTab:state.activeTab},null,2);navigator.clipboard.writeText(text).then(()=>alert('Snapshot copied to clipboard'),()=>alert('Unable to copy. You can still select and copy manually.'));});
  document.getElementById('btn-print').addEventListener('click',()=>{window.print();});
  function updateRegionFromPreset(){const p=REGION_PRESETS[state.regionPreset];state.regionIndex=p?p.index:1;document.getElementById('regionIndexLabel').textContent=`Cost index ${state.regionIndex.toFixed(2)}×`;document.getElementById('region-idx').textContent=`${state.regionIndex.toFixed(2)}×`;save('regionPreset',state.regionPreset);save('regionIndex',state.regionIndex);}
  updateRegionFromPreset();refresh();
})();