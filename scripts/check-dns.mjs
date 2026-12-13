import fs from 'node:fs/promises';
import dns from 'node:dns';
import net from 'node:net';

const { Resolver } = dns.promises;
const GAMES_FILE = './data/games.json';

function isIpv4(value) {
  return typeof value === 'string' && /^\d{1,3}(\.\d{1,3}){3}$/.test(value.trim());
}

function checkTcpPort(host, port = 53, timeoutMs = 3000) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let settled = false;

    const finish = (result) => {
      if (!settled) {
        settled = true;
        socket.destroy();
        resolve(result);
      }
    };

    socket.setTimeout(timeoutMs);
    socket.on('connect', () => finish(true));
    socket.on('timeout', () => finish(false));
    socket.on('error', () => finish(false));
  });
}

async function resolveWithTimeout(dnsServer, domain, timeoutMs = 4000) {
  const resolver = new Resolver();
  resolver.setServers([dnsServer]);

  const timeout = new Promise((_, reject) =>
    setTimeout(() => reject(new Error('DNS Timeout')), timeoutMs)
  );

  return Promise.race([resolver.resolve4(domain), timeout]);
}

async function checkGameServer(game) {
  const now = new Date().toISOString();
  const primaryIp = game.dns_primary?.trim();

  // Для патчей или записей без IP-адреса DNS обновляем только время проверки
  if (!isIpv4(primaryIp)) {
    return {
      ...game,
      last_checked: now
    };
  }

  // Если тестовый домен не указан — проверяем хотя бы доступность порта 53 DNS-сервера
  if (!game.test_domain || !game.test_domain.trim()) {
    const portOpen = await checkTcpPort(primaryIp, 53, 3000);
    console.log(`[DNS-PORT] ${game.title} (${primaryIp}:53) -> ${portOpen ? 'reachable' : 'no-tcp53'}`);
    return {
      ...game,
      last_checked: now
    };
  }

  try {
    const addresses = await resolveWithTimeout(primaryIp, game.test_domain.trim(), 4000);
    if (Array.isArray(addresses) && addresses.length > 0) {
      console.log(`[OK] ${game.title} (${primaryIp}) ${game.test_domain} -> ${addresses.join(', ')}`);
      return {
        ...game,
        online_status: game.online_status === 'offline' ? 'online' : game.online_status,
        last_checked: now
      };
    }
  } catch (err) {
    const portOpen = await checkTcpPort(primaryIp, 53, 2500);
    console.warn(
      `[WARN] ${game.title} (${primaryIp}, ${game.test_domain}): ${err.message} | tcp53=${portOpen}`
    );

    // Не затираем рабочий статус (online/partial) из-за сетевых особенностей GitHub Actions
    const nextStatus =
      game.online_status === 'offline' && !portOpen ? 'offline' : game.online_status;

    return {
      ...game,
      online_status: nextStatus,
      last_checked: now
    };
  }

  return {
    ...game,
    last_checked: now
  };
}

async function main() {
  const raw = await fs.readFile(GAMES_FILE, 'utf-8');
  const games = JSON.parse(raw);

  if (!Array.isArray(games)) {
    throw new Error('data/games.json должен содержать JSON-массив');
  }

  const updatedGames = [];
  for (const game of games) {
    const updated = await checkGameServer(game);
    updatedGames.push(updated);
  }

  await fs.writeFile(GAMES_FILE, JSON.stringify(updatedGames, null, 2) + '\n', 'utf-8');
  console.log('Проверка завершена, data/games.json обновлен.');
}

main().catch((err) => {
  console.error('Ошибка проверки серверов:', err);
  process.exitCode = 1;
});
