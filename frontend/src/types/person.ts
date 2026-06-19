export type Person = {
  id: number;
  fatherId?: number;
  fullName: string;
  nameNe?: string;
  photo?: string;
  photos?: string[];
  profession?: string;
  professionNe?: string;
  generationLevel: number;
  address: {
    country?: string;
    district: string;
    municipality: string;
    ward?: string | number;
    tole?: string;
  };
  gender: "Male" | "Female";
  dob: string;
  marriageDate?: string;
  dateOfDeath?: string;
  mobile?: string;
  email?: string;
  maritalStatus?: "Single" | "Married" | "Divorced" | "Widowed";
  spouseName?: string;
  extraDetails?: string;
  isDeceased: boolean;
};
