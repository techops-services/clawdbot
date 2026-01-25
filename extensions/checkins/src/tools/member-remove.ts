/**
 * Member remove tool for the check-ins extension.
 */

import { Type } from "@sinclair/typebox";

import type { CheckinsStorage } from "../storage.js";
import { isDiscordAdmin } from "../permissions.js";

/**
 * Create the member-remove tool.
 *
 * @param storage - CheckinsStorage instance
 * @returns Tool definition for checkins_member_remove
 */
export function createMemberRemoveTool(storage: CheckinsStorage) {
  return {
    name: "checkins_member_remove",
    description: "Remove a member from a team. Requires confirmation.",
    parameters: Type.Object({
      serverId: Type.String({ description: "Discord server/guild ID" }),
      userId: Type.String({ description: "Discord user ID of requester (admin)" }),
      targetUserId: Type.String({ description: "Discord user ID to remove" }),
      teamName: Type.String({ description: "Team name to remove member from" }),
      confirm: Type.Optional(Type.Boolean({ description: "Set to true to confirm removal" })),
      accountId: Type.Optional(Type.String({ description: "Discord account ID for multi-account" })),
    }),
    async execute(_id: string, params: Record<string, unknown>) {
      const serverId = String(params.serverId);
      const userId = String(params.userId);
      const targetUserId = String(params.targetUserId);
      const teamName = String(params.teamName).trim();
      const confirm = params.confirm === true;
      const accountId = params.accountId ? String(params.accountId) : undefined;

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

      // Find member
      const member = storage.getMemberByDiscordId(team.id, targetUserId);
      if (!member) {
        return {
          content: [{ type: "text", text: `<@${targetUserId}> is not on ${teamName}` }],
          isError: true,
        };
      }

      // Require confirmation
      if (!confirm) {
        return {
          content: [
            {
              type: "text",
              text: `Are you sure you want to remove <@${targetUserId}> from ${teamName}? Set confirm=true to proceed.`,
            },
          ],
          details: { requiresConfirmation: true },
        };
      }

      // Remove member
      storage.removeMember(member.id);

      return {
        content: [{ type: "text", text: `Removed <@${targetUserId}> from ${teamName}` }],
      };
    },
  };
}
