-- Sākuma atsauces dati Neon PostgreSQL datubāzei.
insert into public.institutions(name,type) values
('Ventspils Valsts 1. ģimnāzija','vidusskola'),('Ventspils Tehnoloģiju vidusskola','vidusskola'),
('Ventspils 4. vidusskola','vidusskola'),('Ventspils 6. vidusskola','vidusskola'),
('Ventspils 1. pamatskola','pamatskola'),
('Ventspils Krišjaņa Valdemāra pamatskola','pamatskola'),('Ventspils Centra sākumskola','sākumskola'),
('Ventspils pirmsskolas izglītības iestāde “Saulīte”','pirmsskola'),
('Ventspils pirmsskolas izglītības iestāde “Varavīksne”','pirmsskola'),
('PII “Vāverīte”','pirmsskola'),('PII “Zvaigznīte”','pirmsskola'),
('PII “Bitīte”','pirmsskola'),('PII “Rūķitis”','pirmsskola'),
('PII “Eglīte”','pirmsskola') on conflict do nothing;
insert into public.subjects(name) select unnest(array[
'Latviešu valoda','Matemātika','Angļu valoda','Dabaszinības','Vēsture','Sports','Mūzika',
'Vizuālā māksla','Datorika','Sociālās zinības','Klases audzināšana','Atbalsta personāls',
'Vadība un līderība','Digitālās prasmes','Iekļaujošā izglītība']) on conflict do nothing;
insert into public.education_stages(name) select unnest(array[
'Pirmsskola','Sākumskola','Pamatskola','Vidusskola','Interešu izglītība','Atbalsta personāls','Vadība']) on conflict do nothing;
insert into public.target_audiences(name) select unnest(array[
'Pirmsskola','Pirmsskola + sākumskola','Sākumskola','Pamatskola','Vidusskola','Atbalsta personāls',
'Interešu izglītība','Vadības komandas','Jauktas grupas']) on conflict do nothing;
insert into public.professional_roles(name) select unnest(array[
'Pedagogs','Metodiķis','Kursu vadītājs','Mācību jomas vadītājs']) on conflict do nothing;
insert into public.providers(name,provider_type,contact_person,email) values
('Ventspils Izglītības pārvalde','internal','Irīna Lučina','izglitiba@ventspils.lv'),
('Ventspils Digitālais centrs','internal','Sandra Ozola','macibas@digitalaiscentrs.lv'),
('Latvijas Universitāte','external','Agnese Ziediņa','agnese@lu.lv'),
('Metodiskais centrs “Izaugsme”','external','Andris Siliņš','andris@izaugsme.lv') on conflict do nothing;
insert into public.instructors(full_name,provider_id,email,specialization)
select 'Sandra Ozola',id,'sandra.ozola@digitalaiscentrs.lv','Digitālās prasmes' from public.providers where name='Ventspils Digitālais centrs'
union all select 'Agnese Ziediņa',id,'agnese@lu.lv','Iekļaujošā izglītība' from public.providers where name='Latvijas Universitāte'
union all select 'Andris Siliņš',id,'andris@izaugsme.lv','Vadība un līderība' from public.providers where name='Metodiskais centrs “Izaugsme”';

insert into public.courses(title,description,course_type,total_hours,minimum_hours,provider_id,instructor_id,status,approval_required,capacity)
select 'Digitālie rīki mācību procesā','Praktiska programma digitālo rīku jēgpilnai izmantošanai mācību procesā.','pilnais_kurss'::course_type,48,24,p.id,i.id,'published'::course_status,true,24 from public.providers p join public.instructors i on i.provider_id=p.id where p.name='Ventspils Digitālais centrs'
union all select 'Iekļaujošā izglītība klasē','Metodes skolēnu daudzveidīgo vajadzību atbalstam.','obligatais_minimums'::course_type,24,24,p.id,i.id,'published'::course_status,false,30 from public.providers p join public.instructors i on i.provider_id=p.id where p.name='Latvijas Universitāte'
union all select 'AI rīki pedagoga ikdienā','Mākslīgā intelekta rīki stundu plānošanai un materiālu izveidei.','modulis'::course_type,8,8,p.id,i.id,'published'::course_status,false,20 from public.providers p join public.instructors i on i.provider_id=p.id where p.name='Ventspils Digitālais centrs'
union all select 'Vadības komandu līderības darbnīca','Pārmaiņu vadība un komandas sadarbība.','atsevisks_kurss'::course_type,12,12,p.id,i.id,'planned'::course_status,true,18 from public.providers p join public.instructors i on i.provider_id=p.id where p.name='Metodiskais centrs “Izaugsme”';
