# POS Mobile

Production-grade universal SaaS POS app built with Expo (Expo Go compatible).

## Stack

| Category | Library |
|---|---|
| Framework | Expo ~51 + React Native 0.74 |
| Language | TypeScript (strict) |
| State | Zustand (global) + React Query (server) |
| Offline storage | MMKV |
| Secure tokens | Expo SecureStore |
| HTTP | Axios with interceptors |
| Validation | Zod |
| Navigation | React Navigation v6 |
| List performance | FlashList |
| Camera | Expo Camera + Image Picker |
| Network | NetInfo |
| Tests | Jest + jest-expo |

## Project Structure

```
src/
├── App.tsx                    # Root component + QueryClient + SyncController
├── api/                       # Axios client, endpoints, types
├── auth/                      # Login screen, hooks, service
├── pos/                       # POS screen, cart, shift, refund, payment
├── inventory/                 # Inventory list, stock adjust, invoice scan
├── dashboard/                 # Analytics dashboard
├── billing/                   # Subscription & AI budget
├── ai/                        # AI chat + jobs screens
├── sync/                      # Offline sync engine (bootstrap/push/pull)
├── navigation/                # App, Auth, Main navigators
├── store/                     # Zustand stores (auth, cart, shift, sync)
├── hooks/                     # usePermission, useNetInfo
├── rbac/                      # Permission map + guards
├── utils/                     # idempotency, orderMath, storage, secureStorage
├── components/
│   ├── common/                # Button, Input, Card, Badge
│   └── guards/                # PermissionGuard, SubscriptionGuard
└── types/                     # domain.ts, api.ts
__tests__/
├── unit/                      # orderMath, idempotency, rbac
└── integration/               # offline sync, refund, multi-tenant
```

## Setup

```bash
# 1. Copy env file
cp .env.example .env

# 2. Edit .env — set your backend URL
EXPO_PUBLIC_API_URL=http://YOUR_LOCAL_IP:3000

# 3. Install dependencies
npm install

# 4. Start Expo
npx expo start
```

Open Expo Go on your phone and scan the QR code.

## Run Instructions

### Start the app
```bash
npx expo start          # Expo Go (dev)
npx expo start --clear  # Clear Metro cache
```

### Run tests
```bash
npm test                # All tests
npm run test:coverage   # With coverage report
npx jest --testPathPattern=orderMath   # Single test file
```

### Simulate offline mode
1. Start the app on a device
2. Enable airplane mode on the device
3. Try creating an order — it will queue locally (orange "OFFLINE" badge appears)
4. Disable airplane mode — the SyncController auto-syncs every 30s
5. Check the shift screen — pending count badge shows in header

### Test sync flow
```bash
# Watch sync logs
npx expo start --clear
# On device: Settings > Toggle airplane mode
# Check header badge: "N pending"
# Come back online → badge clears after sync
```

### Test roles
Each role sees different tabs:

| Role (backend) | Tabs visible |
|---|---|
| tenant_admin (owner) | POS, Shift, Inventory, Dashboard, AI, Billing |
| manager | POS, Shift, Inventory, Dashboard, AI |
| cashier (seller) | POS, Shift |
| analyst (inventory) | Inventory |

Log in with different user accounts to test RBAC.

## Security Notes

- JWT stored in Expo SecureStore (encrypted on-device)
- Access token auto-refreshed before expiry
- All requests attach `x-tenant-id` from decoded JWT (not user-controlled)
- Offline events validated against RBAC before queuing
- Idempotency keys prevent duplicate orders on retry
- AI budget cap enforced server-side before every Claude request
- Zod validates all API responses (contract tests)

## Backend Config

All traffic routes through the API gateway at `EXPO_PUBLIC_API_URL` (default: `http://localhost:3000`).

The gateway proxies:
- `/auth/*` → auth-service :3001
- `/orders/*`, `/shifts/*` → sales-service :3003
- `/products/*`, `/stock/*` → inventory-service :3004
- `/billing/*` → billing-service :3005
- `/reports/*` → analytics-service :3006
- `/ai/*` → ai-orchestrator-service :3010
- `/sync/*` → offline-sync-service :3008
