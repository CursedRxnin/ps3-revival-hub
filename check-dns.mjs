import fs from 'node:fs/promises';
import dns from 'node:dns';

const { Resolver } = dns.promises;
const GAMES_FILE = './data/games.json';

async function checkGameServer(game) {

  if (!game.dns_primary || !game.dns_primary.match(/^\d+\.\d+\.\d+\.\d+$/) || !game.test_domain) {
    return {
      ...game,
      last_checked: new Date().toISOString()
    };
  }

  const resolver = new Resolver();
  resolver.setServers([game.dns_primary]);

  try {
    // Таймаут 5 секунд на ответ DNS
    const timeout = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('DNS Timeout')), 5000)
    );

    const addresses = await Promise.race([
      resolver.resolve4(game.test_domain),
      timeout
    ]);

    if (addresses && addresses.length > 0) {
      console.log(`[OK] ${game.title} (${game.dns_primary}) -> ${addresses.join(', ')}`);
      return {
        ...game,
        online_status: game.online_status === 'offline' ? 'online' : game.online_status,
        last_checked: new Date().toISOString()
      };
    }
  } catch (err) {
    console.warn(`[FAIL] ${game.title} (${game.dns_primary}): ${err.message}`);
    return {
      ...game,
      online_status: 'offline',
      last_checked: new Date().toISOString()
    };
  }

  return game;
}

async function main() {
  const raw = await fs.readFile(GAMES_FILE, 'utf-8');
  const games = JSON.parse(raw);

  const updatedGames = [];
  for (const game of games) {
    const updated = await checkGameServer(game);
    updatedGames.push(updated);
  }

  await fs.writeFile(GAMES_FILE, JSON.stringify(updatedGames, null, 2) + '\n', 'utf-8');
  console.log('Проверка завершена, games.json обновлен.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});