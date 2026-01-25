/**
 * Team creation tool for the check-ins extension.
 */

import { Type } from "@sinclair/typebox";

import type { CheckinsStorage } from "../storage.js";
import { isDiscordAdmin } from "../permissions.js";

/**
 * Create the team-create tool.
 *
 * @param storage - CheckinsStorage instance
 * @returns Tool definition for checkins_team_create
 */
export function createTeamCreateTool(storage: CheckinsStorage) {
  return {
    name: "checkins_team_create",
    description: "Create a new team for check-ins. Requires Discord server admin.",
    parameters: Type.Object({
      serverId: Type.String({ description: "Discord server/guild ID" }),
      userId: Type.String({ description: "Discord user ID of requester" }),
      teamName: Type.String({ description: "Name for the new team" }),
      channelId: Type.Optional(Type.String({ description: "Discord channel ID for standup posts" })),
      accountId: Type.Optional(Type.String({ description: "Discord account ID for multi-account" })),
    }),
    async execute(_id: string, params: Record<string, unknown>) {
      const serverId = String(params.serverId);
      const userId = String(params.userId);
      const teamName = String(params.teamName).trim();
      const channelId = params.channelId ? String(params.channelId) : undefined;
      const accountId = params.accountId ? String(params.accountId) : undefined;

      // Validate team name
      if (!teamName) {
        return {
          content: [{ type: "text", text: "Team name is required" }],
          isError: true,
        };
      }

      // Permission check
      const isAdmin = await isDiscordAdmin({ guildId: serverId, userId, accountId });
      if (!isAdmin) {
        return {
          content: [{ type: "text", text: "Only server admins can manage teams" }],
          isError: true,
        };
      }

      // Check for duplicate
      const existing = storage.getTeamByName(serverId, teamName);
      if (existing) {
        return {
          content: [{ type: "text", text: `Team "${teamName}" already exists` }],
          isError: true,
        };
      }

      // Create team
      const team = storage.createTeam({
        serverId,
        name: teamName,
        channelId,
        discordAccountId: accountId,
      });

      return {
        content: [{ type: "text", text: `Created team "${teamName}"` }],
        details: { team },
      };
    },
  };
}
