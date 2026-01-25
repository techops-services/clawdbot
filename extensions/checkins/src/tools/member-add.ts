/**
 * Member add tool for the check-ins extension.
 */

import { Type } from "@sinclair/typebox";

import type { CheckinsStorage } from "../storage.js";
import { isDiscordAdmin } from "../permissions.js";
import { normalizeTimezone } from "../timezone.js";

/**
 * Create the member-add tool.
 *
 * @param storage - CheckinsStorage instance
 * @returns Tool definition for checkins_member_add
 */
export function createMemberAddTool(storage: CheckinsStorage) {
  return {
    name: "checkins_member_add",
    description: "Add a member to a team. Timezone is required. One team per member per server.",
    parameters: Type.Object({
      serverId: Type.String({ description: "Discord server/guild ID" }),
      userId: Type.String({ description: "Discord user ID of requester (admin)" }),
      targetUserId: Type.String({ description: "Discord user ID to add" }),
      teamName: Type.String({ description: "Team name to add member to" }),
      timezone: Type.String({ description: "Member timezone (EST, America/New_York, Eastern, etc.)" }),
      accountId: Type.Optional(Type.String({ description: "Discord account ID for multi-account" })),
    }),
    async execute(_id: string, params: Record<string, unknown>) {
      const serverId = String(params.serverId);
      const userId = String(params.userId);
      const targetUserId = String(params.targetUserId);
      const teamName = String(params.teamName).trim();
      const timezoneInput = String(params.timezone).trim();
      const accountId = params.accountId ? String(params.accountId) : undefined;

      // Permission check
      const isAdmin = await isDiscordAdmin({ guildId: serverId, userId, accountId });
      if (!isAdmin) {
        return {
          content: [{ type: "text", text: "Only server admins can manage teams" }],
          isError: true,
        };
      }

      // Normalize timezone
      const timezone = normalizeTimezone(timezoneInput);
      if (!timezone) {
        return {
          content: [
            {
              type: "text",
              text: `Unknown timezone: "${timezoneInput}". Try "America/New_York", "EST", or "Eastern".`,
            },
          ],
          isError: true,
        };
      }

      // Find target team
      const team = storage.getTeamByName(serverId, teamName);
      if (!team) {
        const teams = storage.listTeams(serverId);
        const available = teams.map((t) => t.name).join(", ") || "none";
        return {
          content: [{ type: "text", text: `Team not found. Available teams: ${available}` }],
          isError: true,
        };
      }

      // Check if already on this team
      const existingOnTeam = storage.getMemberByDiscordId(team.id, targetUserId);
      if (existingOnTeam) {
        return {
          content: [{ type: "text", text: `<@${targetUserId}> is already on ${teamName}` }],
          isError: true,
        };
      }

      // One team per member per server - check if on another team
      const allTeams = storage.listTeams(serverId);
      let removedFromTeam: string | null = null;
      for (const t of allTeams) {
        const existingMember = storage.getMemberByDiscordId(t.id, targetUserId);
        if (existingMember) {
          // Remove from old team before adding to new
          storage.removeMember(existingMember.id);
          removedFromTeam = t.name;
          break;
        }
      }

      // Add to team
      storage.addMember({
        teamId: team.id,
        discordUserId: targetUserId,
        schedule: { timezone, checkInTime: "17:00", skipWeekends: true },
      });

      // Build response
      let message = `Added <@${targetUserId}> to ${teamName}, timezone ${timezone}`;
      if (removedFromTeam) {
        message += ` (removed from ${removedFromTeam})`;
      }

      return {
        content: [{ type: "text", text: message }],
      };
    },
  };
}
