import fs from 'node:fs/promises';
import dns from 'node:dns';
import net from 'node:net';

const GAMES_FILE = './data/games.json';
const OUTPUT_FILE = './data/monitoring.json';
const { Resolver } = dns.promises;
const isIpv4 = value => typeof value === 'string' && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(value.trim()) && value.split('.').every(n => Number(n) <= 255);
function tcpCheck(host, port=53, timeoutMs=3500) { return new Promise(resolve => { const socket=net.createConnection({host,port}); let done=false; const finish=reachable=>{if(done)return;done=true;socket.destroy();resolve(reachable)}; socket.setTimeout(timeoutMs); socket.once('connect',()=>finish(true)); socket.once('timeout',()=>finish(false)); socket.once('error',()=>finish(false)); }); }
async function dnsCheck(server, domain) { const resolver=new Resolver(); resolver.setServers([server]); return await Promise.race([resolver.resolve4(domain).then(a=>Array.isArray(a)&&a.length>0),new Promise((_,reject)=>setTimeout(()=>reject(new Error('DNS timeout')),4500))]); }
async function main(){const games=JSON.parse(await fs.readFile(GAMES_FILE,'utf8'));let previous={};try{previous=JSON.parse(await fs.readFile(OUTPUT_FILE,'utf8')).games||{}}catch{};const results={};for(const game of games){const ip=(game.dns_primary||'').trim();const checked_at=new Date().toISOString();let dnsResult={status:'not_tested',method:'No numeric DNS server configured',checked_at};if(isIpv4(ip)){if(game.test_domain?.trim()){try{const ok=await dnsCheck(ip,game.test_domain.trim());dnsResult={status:ok?'reachable':'failed',method:`DNS A query: ${game.test_domain.trim()}`,checked_at};}catch(e){dnsResult={status:'failed',method:`DNS A query: ${game.test_domain.trim()} (${e.message})`,checked_at};}}else{const ok=await tcpCheck(ip,53);dnsResult={status:ok?'reachable':'failed',method:'TCP port 53 reachability only',checked_at};}}results[game.id]={dns:dnsResult,previous_dns:previous[game.id]?.dns||null,gameplay_status:'not_tested',note:'DNS reachability is not proof of game authentication, matchmaking, session hosting or trophy synchronization.'};console.log(`${game.title}: ${dnsResult.status} (${dnsResult.method})`);}await fs.writeFile(OUTPUT_FILE,JSON.stringify({updated_at:new Date().toISOString(),scope:'DNS/network reachability only; no gameplay claims',games:results},null,2)+'\n');}
main().catch(e=>{console.error(e);process.exitCode=1});
