/**
 * Vacation tool for the check-ins extension.
 */

import { Type } from "@sinclair/typebox";

import type { CheckinsStorage } from "../storage.js";
import { isDiscordAdmin } from "../permissions.js";
import { parseVacationEnd } from "../timezone.js";

/**
 * Create the vacation tool.
 *
 * @param storage - CheckinsStorage instance
 * @returns Tool definition for checkins_vacation
 */
export function createVacationTool(storage: CheckinsStorage) {
  return {
    name: "checkins_vacation",
    description:
      "Set vacation mode for a team member. Members can set their own; admins can set for others.",
    parameters: Type.Object({
      serverId: Type.String({ description: "Discord server/guild ID" }),
      requestingUserId: Type.String({ description: "Discord user ID making the request" }),
      targetUserId: Type.String({ description: "Discord user ID to set vacation for" }),
      action: Type.Unsafe<"enable" | "disable">({
        type: "string",
        enum: ["enable", "disable"],
        description: "Enable or disable vacation mode",
      }),
      until: Type.Optional(
        Type.String({
          description: "Vacation end date (natural language: 'Friday', 'Jan 30', etc.)",
        }),
      ),
      accountId: Type.Optional(
        Type.String({ description: "Discord account ID for multi-account" }),
      ),
    }),
    async execute(_id: string, params: Record<string, unknown>) {
      const serverId = String(params.serverId);
      const requestingUserId = String(params.requestingUserId);
      const targetUserId = String(params.targetUserId);
      const action = String(params.action) as "enable" | "disable";
      const until = params.until ? String(params.until).trim() : undefined;
      const accountId = params.accountId ? String(params.accountId) : undefined;

      // Self-action is always allowed
      const isSelf = requestingUserId === targetUserId;
      if (!isSelf) {
        // Modifying someone else requires admin
        const isAdmin = await isDiscordAdmin({ guildId: serverId, userId: requestingUserId, accountId });
        if (!isAdmin) {
          return {
            content: [{ type: "text", text: "Only server admins can manage other members' vacation" }],
            isError: true,
          };
        }
      }

      // Find member by Discord user ID across all teams
      const teams = storage.listTeams(serverId);
      let member = null;
      for (const team of teams) {
        member = storage.getMemberByDiscordId(team.id, targetUserId);
        if (member) break;
      }

      if (!member) {
        return {
          content: [{ type: "text", text: `<@${targetUserId}> is not a member of any team` }],
          isError: true,
        };
      }

      if (action === "disable") {
        storage.updateMember(member.id, { vacationUntil: null });
        return {
          content: [{ type: "text", text: `Vacation disabled for <@${targetUserId}>. Check-ins resume.` }],
        };
      }

      // Enable vacation
      let vacationUntil: number | null = null;
      if (until) {
        vacationUntil = parseVacationEnd(until);
        if (!vacationUntil) {
          return {
            content: [
              {
                type: "text",
                text: `Could not parse date: "${until}". Try "until Friday", "Jan 30", or "next Monday".`,
              },
            ],
            isError: true,
          };
        }
      }

      storage.updateMember(member.id, { vacationUntil });

      // Build response
      let message: string;
      if (vacationUntil) {
        const endDate = new Date(vacationUntil);
        message = `<@${targetUserId}> is now on vacation until ${endDate.toLocaleDateString("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}`;
      } else {
        message = `<@${targetUserId}> is now on vacation (indefinite)`;
      }

      return {
        content: [{ type: "text", text: message }],
      };
    },
  };
}
