type NamedCategory = {
  discipline: string;
  grade_group_name: string | null;
  age_label: string;
  gender: string;
  weight_label: string;
};

export function categoryName({ discipline, grade_group_name, age_label, gender, weight_label }: NamedCategory) {
  const isPoomsae = discipline === "POOMSAE";
  const shownGender = gender === "MALE" ? "Masculino" : "Femenino";
  return [isPoomsae && "Poomsae", grade_group_name, age_label, shownGender, !isPoomsae && weight_label].filter(Boolean).join(" · ");
}
