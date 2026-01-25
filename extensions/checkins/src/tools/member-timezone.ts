/**
 * Member timezone tool for the check-ins extension.
 */

import { Type } from "@sinclair/typebox";

import type { CheckinsStorage } from "../storage.js";
import { isDiscordAdmin } from "../permissions.js";
import { normalizeTimezone } from "../timezone.js";

/**
 * Create the member-timezone tool.
 *
 * @param storage - CheckinsStorage instance
 * @returns Tool definition for checkins_member_timezone
 */
export function createMemberTimezoneTool(storage: CheckinsStorage) {
  return {
    name: "checkins_member_timezone",
    description: "Update a member's timezone. Accepts flexible formats (EST, America/New_York, Eastern).",
    parameters: Type.Object({
      serverId: Type.String({ description: "Discord server/guild ID" }),
      userId: Type.String({ description: "Discord user ID of requester (admin)" }),
      targetUserId: Type.String({ description: "Discord user ID to update" }),
      timezone: Type.String({ description: "New timezone (EST, America/New_York, Eastern, etc.)" }),
      accountId: Type.Optional(Type.String({ description: "Discord account ID for multi-account" })),
    }),
    async execute(_id: string, params: Record<string, unknown>) {
      const serverId = String(params.serverId);
      const userId = String(params.userId);
      const targetUserId = String(params.targetUserId);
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

      // Find member across all teams in server
      const teams = storage.listTeams(serverId);
      let member = null;
      let memberTeam = null;
      for (const team of teams) {
        member = storage.getMemberByDiscordId(team.id, targetUserId);
        if (member) {
          memberTeam = team;
          break;
        }
      }

      if (!member || !memberTeam) {
        return {
          content: [{ type: "text", text: `<@${targetUserId}> is not a member of any team` }],
          isError: true,
        };
      }

      // Update timezone
      storage.updateMember(member.id, {
        schedule: { ...member.schedule, timezone },
      });

      return {
        content: [
          { type: "text", text: `Updated <@${targetUserId}>'s timezone to ${timezone}` },
        ],
      };
    },
  };
}
