document.addEventListener('DOMContentLoaded',function(){
  document.querySelectorAll('[data-drogo-account]').forEach(function(root){
    var search=root.querySelector('[data-order-search]');
    if(search){search.addEventListener('input',function(){var q=search.value.trim().toLowerCase();root.querySelectorAll('[data-order-item]').forEach(function(item){item.hidden=!item.getAttribute('data-order-search-text').includes(q);});});}
  });
  document.querySelectorAll('[data-address-toggle]').forEach(function(button){
    button.addEventListener('click',function(){
      var key=button.getAttribute('data-address-toggle');
      var target=key==='new'?document.getElementById('NewAddressForm'):document.getElementById('EditAddress_'+key.replace('edit-',''));
      if(target){target.classList.toggle('is-open');if(target.classList.contains('is-open'))target.scrollIntoView({behavior:'smooth',block:'nearest'});}
    });
  });
  document.querySelectorAll('[data-country-select]').forEach(function(country){
    var province=country.closest('form')?.querySelector('[data-province-select]');
    if(!province)return;
    function setProvince(){
      var selected=country.options[country.selectedIndex];
      var raw=selected&&selected.getAttribute('data-provinces');
      var provinces=[];
      try{provinces=JSON.parse(raw||'[]')}catch(e){}
      province.innerHTML='';
      provinces.forEach(function(entry){var option=document.createElement('option');option.value=entry[0];option.textContent=entry[0];province.appendChild(option);});
      province.disabled=provinces.length===0;
      var def=province.getAttribute('data-default');
      if(def)province.value=def;
    }
    var desired=country.getAttribute('data-default');
    if(desired){for(var i=0;i<country.options.length;i++){if(country.options[i].text===desired||country.options[i].value===desired){country.selectedIndex=i;break;}}}
    setProvince();country.addEventListener('change',setProvince);
  });
});