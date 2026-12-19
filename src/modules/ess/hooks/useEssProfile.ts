import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  profileApi,
  profileKeys,
  type BankProfile,
  type IdentityProfile,
  type UpdateProfile,
} from '@/services/hrms/profile';
import { notify } from '@/services/notification/toast.service';

export function useEssProfile() {
  return useQuery({
    queryKey: profileKeys.detail(),
    queryFn: () => profileApi.get(),
  });
}

export function useEssProfileLookups(enabled: boolean) {
  return useQuery({
    queryKey: [...profileKeys.all, 'lookups'] as const,
    queryFn: () => profileApi.lookups(),
    enabled,
  });
}

export function useEssIdentity(forEdit: boolean, enabled = true) {
  return useQuery({
    queryKey: [...profileKeys.all, 'identity', forEdit] as const,
    queryFn: () => profileApi.identity(forEdit),
    enabled,
  });
}

export function useEssBank(forEdit: boolean, enabled = true) {
  return useQuery({
    queryKey: [...profileKeys.all, 'bank', forEdit] as const,
    queryFn: () => profileApi.bank(forEdit),
    enabled,
  });
}

export function useEssSection<T extends Record<string, unknown>>(section: string, enabled = true) {
  return useQuery({
    queryKey: profileKeys.section(section),
    queryFn: () => profileApi.list<T>(section),
    enabled,
  });
}

export function useEssUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpdateProfile) => profileApi.update(dto),
    onSuccess: async () => {
      notify.success('Profile saved');
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not update profile'),
  });
}

export function useEssSaveIdentity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: IdentityProfile) => profileApi.saveIdentity(dto),
    onSuccess: async () => {
      notify.success('Identity details saved');
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save identity'),
  });
}

export function useEssSaveBank() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: BankProfile) => profileApi.saveBank(dto),
    onSuccess: async () => {
      notify.success('Bank details saved');
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save bank details'),
  });
}

export function useEssUploadPhoto() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => profileApi.uploadPhoto(file),
    onSuccess: async () => {
      notify.success('Photo updated');
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not upload photo'),
  });
}

export function useEssSaveSection(section: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      dto,
      file,
    }: {
      id?: string;
      dto: Record<string, unknown>;
      file?: File | null;
    }) => {
      if (section === 'documents' && file) {
        return profileApi.uploadDocument(file, id ? { ...dto, id } : dto);
      }
      return id
        ? profileApi.updateSection(section, id, dto)
        : profileApi.create(section, dto);
    },
    onSuccess: async () => {
      notify.success('Saved successfully');
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not save this record'),
  });
}

export function useEssDeleteSection(section: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => profileApi.remove(section, id),
    onSuccess: async () => {
      notify.success('Deleted');
      await queryClient.invalidateQueries({ queryKey: profileKeys.all });
    },
    onError: (error) => notify.error(error, 'Could not delete this record'),
  });
}

export function useEssPhotoSrc(photoIsLocal?: boolean, photoUrl?: string | null) {
  const remote = photoUrl && !photoUrl.startsWith('local:') ? photoUrl : undefined;
  const [blobUrl, setBlobUrl] = useState<string | undefined>();

  useEffect(() => {
    if (!photoIsLocal) return;
    let revoked = '';
    let active = true;
    profileApi
      .getPhotoBlob()
      .then((blob) => {
        if (!active) return;
        revoked = URL.createObjectURL(blob);
        setBlobUrl(revoked);
      })
      .catch(() => {
        if (active) setBlobUrl(undefined);
      });
    return () => {
      active = false;
      if (revoked) URL.revokeObjectURL(revoked);
    };
  }, [photoIsLocal, remote]);

  return photoIsLocal ? blobUrl : remote;
}
