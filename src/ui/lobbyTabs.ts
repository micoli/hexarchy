export const LOBBY_TABS = ['players', 'game', 'preview'] as const
export type LobbyTab = (typeof LOBBY_TABS)[number]
