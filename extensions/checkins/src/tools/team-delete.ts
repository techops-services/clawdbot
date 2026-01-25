/**
 * Team deletion tool for the check-ins extension.
 */

import { Type } from "@sinclair/typebox";

import type { CheckinsStorage } from "../storage.js";
import { isDiscordAdmin } from "../permissions.js";

/**
 * Create the team-delete tool.
 *
 * @param storage - CheckinsStorage instance
 * @returns Tool definition for checkins_team_delete
 */
export function createTeamDeleteTool(storage: CheckinsStorage) {
  return {
    name: "checkins_team_delete",
    description: "Delete a team. Requires confirmation. Removes all members and check-in history.",
    parameters: Type.Object({
      serverId: Type.String({ description: "Discord server/guild ID" }),
      userId: Type.String({ description: "Discord user ID of requester" }),
      teamName: Type.String({ description: "Team name to delete" }),
      confirm: Type.Optional(Type.Boolean({ description: "Set to true to confirm deletion" })),
      accountId: Type.Optional(Type.String({ description: "Discord account ID for multi-account" })),
    }),
    async execute(_id: string, params: Record<string, unknown>) {
      const serverId = String(params.serverId);
      const userId = String(params.userId);
      const teamName = String(params.teamName).trim();
      const confirm = params.confirm === true;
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

      // Find team
      const team = storage.getTeamByName(serverId, teamName);
      if (!team) {
        const teams = storage.listTeams(serverId);
        const available = teams.map((t) => t.name).join(", ") || "none";
        return {
          content: [{ type: "text", text: `Team not found. Available teams: ${available}` }],
          isError: true,
        };
      }

      // Require confirmation
      if (!confirm) {
        const members = storage.listMembers(team.id);
        return {
          content: [
            {
              type: "text",
              text: `Are you sure you want to delete team "${teamName}"? This will remove ${members.length} member(s) and all their check-in history. Set confirm=true to proceed.`,
            },
          ],
          details: { requiresConfirmation: true, memberCount: members.length },
        };
      }

      // Delete team (cascades to members via foreign key)
      storage.deleteTeam(team.id);

      return {
        content: [{ type: "text", text: `Deleted team "${teamName}"` }],
      };
    },
  };
}
