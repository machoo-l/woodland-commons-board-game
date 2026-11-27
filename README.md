# Woodland Commons

A self-hosted, cozy woodland resource-trading game. The application is served by one Node.js container and is designed for Portainer Stacks.

## Features

- Local pass-and-play for two players (the board layout supports up to four player slots).
- Solo play against Moss, a lightweight bot; difficulty selection is provided in the setup screen.
- Online rooms with four-character share codes, up to four players, and live state updates using Socket.IO.
- Gather, plant, adopt, and trade actions; resource costs and scoring; turn order; activity journal.
- Illustrated rules modal, responsive layout, generated SVG forest illustration, synthesized Web Audio click/chime, and mute control.
- No external game-art assets or runtime API dependencies.

## Deploy with Portainer

1. Put this project directory (including `Dockerfile`, `docker-compose.yml`, `package.json`, `server/`, and `src/`) in a Git repository or on a location Portainer can access.
2. In Portainer, open **Stacks → Add stack**.
3. Choose **Repository** and enter the Git repository URL and branch, or use **Web editor** and paste the compose file only if the build context is available to the Docker host. A repository deployment is recommended because the compose file builds from `.`.
4. Set the compose path to `docker-compose.yml`.
5. Deploy the stack. Portainer builds the frontend and creates the Node.js runtime image.
6. Open `http://YOUR-SERVER-IP:4321`.

### Updating

Pull and redeploy the stack after committing changes. The image is built from the repository at deployment time.

### Reverse proxy / HTTPS

For remote access, put the service behind your existing reverse proxy and enable WebSocket proxying for Socket.IO. The host-facing port is 4321 and the container listens internally on port 3000. If Nginx Proxy Manager reaches the service through the Docker host IP, forward to port 4321; if both containers share a Docker network, forward directly to the service name `woodland-commons` on port 3000. Do not expose the application directly to the public internet without TLS and appropriate access controls.

## Local development

Requires Node.js 22 or newer.

```bash
npm install
npm run dev
```

Vite runs on port 5173 and the Socket.IO server on port 3000. For a production build:

```bash
npm run build
npm start
```

## Game rules

Each turn, take exactly one action:

- **Gather:** gain one random resource (berry, wood, or leaf).
- **Plant:** spend 2 wood and 1 leaf; gain one tree and 2 points.
- **Adopt:** spend 2 berries and 1 leaf; welcome an animal and gain 3 points.
- **Trade:** spend 1 wood to gain 2 berries.

The game is open-ended: build your woodland and compare scores. The game state for online rooms is held in server memory; restarting the container clears active rooms. For a persistent production deployment, add a database-backed game store and authentication before exposing it to untrusted public users.

## Operational notes

- Health endpoint: `GET /health`.
- Container listens internally on `0.0.0.0:3000`; Docker publishes it on host port `4321`.
- Socket.IO uses the same HTTP server and port.
- Room state is ephemeral and limited to four players per room.
- The supplied UI and game rules are intentionally lightweight; this is a playable starter game, not a competitive or audited game platform.
