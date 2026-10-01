import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useUpdateProfile } from "@/hooks/use-profile";
import type { ProfileResponse } from "@/types/api.types";

function toDateInputValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

type ProfileFields = {
  name: string;
  phone: string;
  image: string;
  birthday: string;
  gender: string;
};

const EMPTY_FIELDS: ProfileFields = {
  name: "",
  phone: "",
  image: "",
  birthday: "",
  gender: "",
};

export function useProfileEditor(profile: ProfileResponse | undefined) {
  const t = useTranslations("account");
  const updateProfile = useUpdateProfile();
  const [fields, setFields] = useState<ProfileFields>(EMPTY_FIELDS);

  useEffect(() => {
    if (!profile?.user) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFields({
      name: profile.user.name ?? "",
      phone: profile.user.phone ?? "",
      image: profile.user.image ?? "",
      birthday: toDateInputValue(profile.user.birthday),
      gender: profile.user.gender ?? "",
    });
  }, [profile?.user]);

  const handleSaveProfile = async () => {
    try {
      await updateProfile.mutateAsync({
        name: fields.name.trim() || undefined,
        phone: fields.phone.trim() || undefined,
        image: fields.image.trim() || undefined,
        birthday: fields.birthday.trim() || undefined,
        gender: fields.gender.trim() || undefined,
      });
      toast.success(t("profileSaved"));
    } catch {
      toast.error(t("loadError"));
    }
  };

  return {
    name: fields.name,
    setName: (v: string) => setFields((f) => ({ ...f, name: v })),
    phone: fields.phone,
    setPhone: (v: string) => setFields((f) => ({ ...f, phone: v })),
    image: fields.image,
    setImage: (v: string) => setFields((f) => ({ ...f, image: v })),
    birthday: fields.birthday,
    setBirthday: (v: string) => setFields((f) => ({ ...f, birthday: v })),
    gender: fields.gender,
    setGender: (v: string) => setFields((f) => ({ ...f, gender: v })),
    isSaving: updateProfile.isPending,
    handleSaveProfile,
  };
}
