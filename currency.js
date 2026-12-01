/* P&Q V43 — country-based currency selection. KES remains the permanent base currency. */
(() => {
  const STORAGE_KEY = 'pq_currency_preference_v30';
  const RATE_CACHE_KEY = 'pq_currency_rates_v30';
  const supported = [
    ['KES','Kenyan Shilling'],['USD','US Dollar'],['GBP','British Pound'],
    ['EUR','Euro'],['SSP','South Sudanese Pound'],['UGX','Ugandan Shilling'],
    ['TZS','Tanzanian Shilling'],['RWF','Rwandan Franc'],['BIF','Burundian Franc'],
    ['CAD','Canadian Dollar'],['AUD','Australian Dollar']
  ];
  const countryCurrency = {
    'Kenya':'KES','Uganda':'UGX','South Sudan':'SSP','Tanzania':'TZS','Rwanda':'RWF','Burundi':'BIF',
    'United States':'USD','United States of America':'USD','USA':'USD',
    'United Kingdom':'GBP','UK':'GBP','Ireland':'EUR','Germany':'EUR','France':'EUR','Spain':'EUR','Italy':'EUR',
    'Netherlands':'EUR','Belgium':'EUR','Austria':'EUR','Portugal':'EUR','Finland':'EUR','Greece':'EUR',
    'Canada':'CAD','Australia':'AUD','New Zealand':'AUD'
  };
  const zoneCurrency = {
    'Africa/Nairobi':'KES','Africa/Mogadishu':'KES','Africa/Kampala':'UGX','Africa/Juba':'SSP',
    'Africa/Dar_es_Salaam':'TZS','Africa/Kigali':'RWF','Africa/Bujumbura':'BIF',
    'Europe/London':'GBP','Europe/Dublin':'EUR','Europe/Berlin':'EUR','Europe/Paris':'EUR',
    'Europe/Madrid':'EUR','Europe/Rome':'EUR','Europe/Amsterdam':'EUR','Europe/Brussels':'EUR',
    'America/New_York':'USD','America/Chicago':'USD','America/Denver':'USD','America/Los_Angeles':'USD',
    'America/Toronto':'CAD','America/Vancouver':'CAD','Australia/Sydney':'AUD','Australia/Melbourne':'AUD'
  };
  function detectCurrency() {
    try {
      const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (zoneCurrency[zone]) return zoneCurrency[zone];
    } catch (_) {}
    try {
      const region = new Intl.Locale(navigator.language).region;
      const regionMap = {KE:'KES',US:'USD',GB:'GBP',IE:'EUR',DE:'EUR',FR:'EUR',ES:'EUR',IT:'EUR',NL:'EUR',BE:'EUR',AT:'EUR',PT:'EUR',FI:'EUR',GR:'EUR',UG:'UGX',SS:'SSP',TZ:'TZS',RW:'RWF',BI:'BIF',CA:'CAD',AU:'AUD',NZ:'AUD'};
      if (regionMap[region]) return regionMap[region];
    } catch (_) {}
    return 'KES';
  }
  let rates = {KES:1};
  const detected = detectCurrency();
  function selectedCurrency() {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved && supported.some(([code])=>code===saved) ? saved : detected;
  }
  function formatKES(value) {
    return 'KSh ' + Number(value || 0).toLocaleString('en-KE',{maximumFractionDigits:0});
  }
  function format(value) {
    const amount = Number(value || 0), code = selectedCurrency(), rate = Number(rates[code]);
    if (!Number.isFinite(rate) || rate <= 0) return formatKES(amount);
    try {
      return new Intl.NumberFormat(undefined,{style:'currency',currency:code,maximumFractionDigits:['KES','UGX','TZS','SSP','RWF','BIF'].includes(code)?0:2}).format(amount*rate);
    } catch (_) { return code+' '+(amount*rate).toLocaleString(); }
  }
  function updateSelector() {
    const select = document.querySelector('.pq-currency-switch select');
    if (select) select.value = localStorage.getItem(STORAGE_KEY) || 'AUTO';
    const label = document.querySelector('.pq-currency-switch span');
    if (label) label.textContent = 'CURRENCY';
  }
  function setCurrency(code, source) {
    if (!supported.some(([item])=>item===code)) return;
    localStorage.setItem(STORAGE_KEY,code);
    updateSelector();
    window.dispatchEvent(new CustomEvent('pq:currency-changed',{detail:{currency:code,source:source||'manual'}}));
  }
  function bindCountrySelectors() {
    ['checkoutCountry','accountRegion','tailorCountry'].forEach(id=>{
      const select=document.getElementById(id);
      if (!select || select.dataset.pqCurrencyBound==='true') return;
      select.dataset.pqCurrencyBound='true';
      select.addEventListener('change',()=>{
        const country=select.value.trim();
        const code=countryCurrency[country];
        if (code) setCurrency(code,'country');
      });
    });
  }
  function mountSelector() {
    const header=document.querySelector('.site-header');
    if (!header || header.querySelector('.pq-currency-switch')) return;
    const label=document.createElement('label');
    label.className='pq-currency-switch';
    label.setAttribute('aria-label','Choose display currency');
    label.title='Country selection automatically sets display currency. You can still choose another currency manually. P&Q records prices and payments in KES.';
    label.innerHTML='<span>CURRENCY</span><select aria-label="Display currency"><option value="AUTO">Auto ('+detected+')</option>'+supported.map(([code,name])=>'<option value="'+code+'">'+code+' · '+name+'</option>').join('')+'</select>';
    const select=label.querySelector('select');
    select.value=localStorage.getItem(STORAGE_KEY)||'AUTO';
    select.addEventListener('change',()=>{
      if (select.value==='AUTO') {
        localStorage.removeItem(STORAGE_KEY);
        updateSelector();
        window.dispatchEvent(new CustomEvent('pq:currency-changed',{detail:{currency:detected,source:'auto'}}));
      } else setCurrency(select.value,'manual');
    });
    const cartButton=header.querySelector('.cart-btn');
    if (cartButton) header.insertBefore(label,cartButton); else header.appendChild(label);
  }
  async function loadRates() {
    try {
      const cached=JSON.parse(localStorage.getItem(RATE_CACHE_KEY)||'null');
      if (cached&&cached.rates&&Date.now()-cached.savedAt<24*60*60*1000) rates=cached.rates;
    } catch (_) {}
    try {
      const response=await fetch('https://open.er-api.com/v6/latest/KES',{cache:'no-store'});
      if (!response.ok) throw new Error('Exchange-rate service unavailable');
      const payload=await response.json();
      if (payload.result!=='success'||!payload.rates) throw new Error('Invalid exchange-rate response');
      rates=payload.rates; rates.KES=1;
      localStorage.setItem(RATE_CACHE_KEY,JSON.stringify({rates,savedAt:Date.now()}));
      window.dispatchEvent(new CustomEvent('pq:currency-rates-updated'));
      window.dispatchEvent(new CustomEvent('pq:currency-changed',{detail:{currency:selectedCurrency(),source:'rates'}}));
    } catch (error) {
      console.warn('P&Q currency rates unavailable; using the most recent cached rates or KES.',error);
    }
  }
  window.PQCurrency={
    baseCurrency:'KES',
    supportedCurrencies:supported.map(([code])=>code),
    getCode:selectedCurrency,
    getDetectedCode:()=>detected,
    getCurrencyForCountry:country=>countryCurrency[String(country||'').trim()]||null,
    setCurrency,
    format,
    isConverted:()=>selectedCurrency()!=='KES',
    refreshRates:loadRates
  };
  const init=()=>{mountSelector();bindCountrySelectors();};
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init);
  else init();
  loadRates();
})();