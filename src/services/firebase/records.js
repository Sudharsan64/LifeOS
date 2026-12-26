export const sections=['health','wealth','relationship'];
const lists={health:['medicines','appointments'],wealth:['transactions'],relationship:['memories','giftIdeas','checkIns','upcomingEvents']};
export function decode(section,json){
 const data=JSON.parse(json);
 if(!lists[section].every(key=>Array.isArray(data?.[key]) && data[key].every(item=>item&&typeof item==='object'))||
 (section!=='relationship'&&(!data.dashboard||typeof data.dashboard!=='object'))||
 (data.history&&!Array.isArray(data.history)))throw new Error('Invalid cloud record');
 return data;
}
export function reconcile(local,remote){
 if(!local||local.json===remote.json||!local.dirty)return 'remote';
 return local.revision===remote.revision?'upload':'conflict';
}
