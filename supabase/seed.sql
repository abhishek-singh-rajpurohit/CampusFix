-- CampusFix Development Reference Seed (Buildings, Departments, Categories)
-- Run after 001_initial_schema.sql. Use scripts/seed-dev.mjs for full demo user + 36 issue records.

insert into public.institutions (id, name, address, latitude, longitude)
values (
  '11111111-1111-1111-1111-111111111111',
  'Navodaya Institute of Technology',
  'Vidya Nagar Campus Road, Bhopal, MP 462003',
  23.2156,
  77.4085
)
on conflict (id) do nothing;

insert into public.departments (id, institution_id, name, description)
values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111111', 'Electrical Maintenance', 'Power, lighting, fans, switches, and backup generators'),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111111', 'Plumbing & Water Works', 'Water supply, dispensers, washroom fittings, and drainage'),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111111', 'IT & Network Support', 'Campus Wi-Fi, projectors, smart boards, and lab systems'),
  ('22222222-2222-2222-2222-222222222204', '11111111-1111-1111-1111-111111111111', 'Civil & Furniture Works', 'Classrooms, seating, elevators, ramps, pathways, and doors'),
  ('22222222-2222-2222-2222-222222222205', '11111111-1111-1111-1111-111111111111', 'Sanitation & Housekeeping', 'Washroom hygiene, waste disposal, and campus cleanliness'),
  ('22222222-2222-2222-2222-222222222206', '11111111-1111-1111-1111-111111111111', 'Hostel & Campus Welfare', 'Hostel rooms, common rooms, library, and general facility upkeep')
on conflict (id) do nothing;

insert into public.categories (id, name_en, name_hi, department_id, icon)
values
  ('33333333-3333-3333-3333-333333333301', 'Electrical', 'विद्युत', '22222222-2222-2222-2222-222222222201', 'Zap'),
  ('33333333-3333-3333-3333-333333333302', 'Plumbing', 'प्लंबिंग', '22222222-2222-2222-2222-222222222202', 'Droplets'),
  ('33333333-3333-3333-3333-333333333303', 'Internet & IT', 'इंटरनेट व IT', '22222222-2222-2222-2222-222222222203', 'Wifi'),
  ('33333333-3333-3333-3333-333333333304', 'Classroom Infrastructure', 'कक्षा बुनियादी ढांचा', '22222222-2222-2222-2222-222222222204', 'Monitor'),
  ('33333333-3333-3333-3333-333333333305', 'Cleaning & Sanitation', 'स्वच्छता व सफाई', '22222222-2222-2222-2222-222222222205', 'Sparkles'),
  ('33333333-3333-3333-3333-333333333306', 'Water Supply', 'जल आपूर्ति', '22222222-2222-2222-2222-222222222202', 'GlassWater'),
  ('33333333-3333-3333-3333-333333333307', 'Hostel', 'छात्रावास', '22222222-2222-2222-2222-222222222206', 'Building2'),
  ('33333333-3333-3333-3333-333333333308', 'Roads & Pathways', 'सड़क व मार्ग', '22222222-2222-2222-2222-222222222204', 'Footprints'),
  ('33333333-3333-3333-3333-333333333309', 'Accessibility', 'सुलभता', '22222222-2222-2222-2222-222222222204', 'Accessibility'),
  ('33333333-3333-3333-3333-333333333310', 'Library', 'पुस्तकालय', '22222222-2222-2222-2222-222222222206', 'BookOpen'),
  ('33333333-3333-3333-3333-333333333311', 'Other', 'अन्य', '22222222-2222-2222-2222-222222222206', 'Wrench')
on conflict (id) do nothing;

insert into public.locations (id, institution_id, building_name, building_code, latitude, longitude)
values
  ('44444444-4444-4444-4444-444444444401', '11111111-1111-1111-1111-111111111111', 'Academic Block A', 'AB-A', 23.2164, 77.4079),
  ('44444444-4444-4444-4444-444444444402', '11111111-1111-1111-1111-111111111111', 'Academic Block B', 'AB-B', 23.2159, 77.4092),
  ('44444444-4444-4444-4444-444444444403', '11111111-1111-1111-1111-111111111111', 'Central Library', 'LIB', 23.2151, 77.4083),
  ('44444444-4444-4444-4444-444444444404', '11111111-1111-1111-1111-111111111111', 'Computer Science Center', 'CSC', 23.2168, 77.4096),
  ('44444444-4444-4444-4444-444444444405', '11111111-1111-1111-1111-111111111111', 'Seminar & Auditorium Hall', 'AUD', 23.2147, 77.4075),
  ('44444444-4444-4444-4444-444444444406', '11111111-1111-1111-1111-111111111111', 'Aravali Boys Hostel', 'BH-1', 23.2139, 77.4098),
  ('44444444-4444-4444-4444-444444444407', '11111111-1111-1111-1111-111111111111', 'Narmada Girls Hostel', 'GH-1', 23.2143, 77.4106),
  ('44444444-4444-4444-4444-444444444408', '11111111-1111-1111-1111-111111111111', 'Student Activity & Canteen Block', 'SAC', 23.2154, 77.4068)
on conflict (id) do nothing;
