import { useCallback, useMemo } from 'react';
import { getDataAdapter } from '../data/adapterFactory';
import { isFirebaseConfigured } from '../data/FirebaseAdapter';
import { DEMO_MEMBER_PASSWORD } from '../data/seedData';
import type { AuditLogEntry, Member } from '../types';
import { hashPassword } from '../utils/crypto';
import { friendlyFirebaseError } from '../utils/firebaseErrors';
import { getDhakaParts } from '../utils/time';
import { useCollection } from './useCollection';
import { useTime } from './useTime';

export const MAX_MEMBERS = 15;
const FB_MODE = isFirebaseConfigured();

export function useMembers() {
  const { data: rawMembers, loading } = useCollection<Member>('members');
  const { monthKey, today, now } = useTime();
  const adapter = getDataAdapter();

  const members = useMemo(
    () => [...rawMembers].sort((a, b) => a.name.localeCompare(b.name)),
    [rawMembers]
  );

  const logAudit = useCallback(
    async (
      actor: string,
      action: string,
      entity: string,
      before: string,
      after: string,
      reason?: string
    ) => {
      const entry: AuditLogEntry = {
        id: `aud_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        monthKey,
        at: now.toISOString(),
        actor,
        action,
        entity,
        before,
        after,
        reason,
      };
      await adapter.set('auditLog', entry.id, entry);
    },
    [adapter, monthKey, now]
  );

  const addMember = useCallback(
    async (
      input: {
        name: string;
        flatRoom: string;
        dept: string;
        phone: string;
        email: string;
        password?: string; // required in Firebase mode
      },
      actor: string
    ): Promise<{ ok: boolean; error?: string }> => {
      if (members.length >= MAX_MEMBERS) {
        return {
          ok: false,
          error: `Maximum capacity of ${MAX_MEMBERS} members reached. Remove a member before adding another.`,
        };
      }
      if (!input.name.trim()) {
        return { ok: false, error: 'Member name is required.' };
      }
      if (!input.email.trim()) {
        return { ok: false, error: 'Email address is required.' };
      }

      if (FB_MODE) {
        // Firebase mode: create Auth account via secondary instance, then write Firestore doc
        if (!input.password || input.password.trim().length < 6) {
          return { ok: false, error: 'Password must be at least 6 characters.' };
        }
        const { getFirebaseInstances } = await import('../data/firebaseApp');
        const { createUserWithEmailAndPassword, signOut } = await import('firebase/auth');
        const { doc, setDoc } = await import('firebase/firestore');
        const { secondaryAuth, db } = getFirebaseInstances();
        try {
          const cred = await createUserWithEmailAndPassword(
            secondaryAuth,
            input.email.trim(),
            input.password.trim()
          );
          await signOut(secondaryAuth); // keep primary auth session alive
          const uid = cred.user.uid;
          const newMember: Member = {
            id: uid,
            name: input.name.trim(),
            flatRoom: input.flatRoom.trim() || 'TBD',
            dept: input.dept.trim() || 'CSE',
            phone: input.phone.trim(),
            email: input.email.trim(),
            passwordHash: '', // not used in Firebase mode
            role: 'member',
            status: 'active',
            longLeave: false,
            joinedAt: today,
          };
          await setDoc(doc(db, 'members', uid), newMember);
          await logAudit(actor, 'ADD_MEMBER', `member:${uid}`, 'none', newMember.name);
          return { ok: true };
        } catch (err: unknown) {
          const code = (err as { code?: string }).code ?? '';
          return { ok: false, error: friendlyFirebaseError(code) };
        }
      }

      // Local mode
      const baseId = input.name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      const id = members.some((m) => m.id === baseId)
        ? `${baseId}_${Date.now().toString().slice(-4)}`
        : baseId || `m_${Date.now()}`;

      const passwordHash = await hashPassword(DEMO_MEMBER_PASSWORD);
      const newMember: Member = {
        id,
        name: input.name.trim(),
        flatRoom: input.flatRoom.trim() || 'TBD',
        dept: input.dept.trim() || 'CSE',
        phone: input.phone.trim(),
        email: input.email.trim() || `${id}@mess.demo`,
        passwordHash,
        role: 'member',
        status: 'active',
        longLeave: false,
        joinedAt: today,
      };
      await adapter.set('members', id, newMember);
      await logAudit(actor, 'ADD_MEMBER', `member:${id}`, 'none', newMember.name);
      return { ok: true };
    },
    [adapter, logAudit, members, today]
  );

  const updateMember = useCallback(
    async (memberId: string, partial: Partial<Member>, actor: string) => {
      const existing = members.find((m) => m.id === memberId);
      await adapter.update('members', memberId, partial);
      if (existing) {
        await logAudit(
          actor,
          'UPDATE_MEMBER',
          `member:${memberId}`,
          JSON.stringify({ status: existing.status, longLeave: existing.longLeave }),
          JSON.stringify(partial)
        );
      }
    },
    [adapter, logAudit, members]
  );

  const removeMember = useCallback(
    async (memberId: string, actor: string) => {
      const existing = members.find((m) => m.id === memberId);
      await adapter.delete('members', memberId);
      if (existing) {
        await logAudit(actor, 'REMOVE_MEMBER', `member:${memberId}`, existing.name, 'deleted');
      }
    },
    [adapter, logAudit, members]
  );

  const toggleDueLock = useCallback(
    async (member: Member, actor: string, reason = 'Unpaid dues after deadline') => {
      const nextStatus = member.status === 'meal_off_due_lock' ? 'active' : 'meal_off_due_lock';
      await adapter.update<Member>('members', member.id, { status: nextStatus });
      await logAudit(
        actor,
        nextStatus === 'meal_off_due_lock' ? 'FORCE_MEAL_OFF' : 'UNLOCK_MEAL',
        `member:${member.id}`,
        member.status,
        nextStatus,
        reason
      );
    },
    [adapter, logAudit]
  );

  const bulkForceOffUnpaid = useCallback(
    async (unpaidMemberIds: string[], actor: string) => {
      const targets = members.filter(
        (m) => unpaidMemberIds.includes(m.id) && m.status !== 'meal_off_due_lock'
      );
      if (targets.length === 0) return 0;
      await adapter.batchWrite(
        targets.map((m) => ({
          type: 'update',
          collection: 'members',
          id: m.id,
          partial: { status: 'meal_off_due_lock' },
        }))
      );
      await logAudit(
        actor,
        'BULK_FORCE_MEAL_OFF',
        'members',
        `${targets.length} active unpaid`,
        'meal_off_due_lock',
        `Bulk lock after ${getDhakaParts(now).dateStr}`
      );
      return targets.length;
    },
    [adapter, logAudit, members, now]
  );

  const toggleLongLeave = useCallback(
    async (member: Member, actor: string) => {
      const next = !member.longLeave;
      await adapter.update<Member>('members', member.id, { longLeave: next });
      await logAudit(
        actor,
        'TOGGLE_LONG_LEAVE',
        `member:${member.id}`,
        String(member.longLeave),
        String(next)
      );
    },
    [adapter, logAudit]
  );

  return {
    members,
    loading,
    isAtCapacity: members.length >= MAX_MEMBERS,
    addMember,
    updateMember,
    removeMember,
    toggleDueLock,
    bulkForceOffUnpaid,
    toggleLongLeave,
  };
}
