-- Treino ABCDE da conta de Matheus (matheus9130@gmail.com) passa a usar as versões que ele faz de fato.
-- Francês e testa na polia (A e E), rosca scott na máquina (B e E), remada baixa aberta (B).
-- O histórico de cargas acompanha o novo nome. Para desfazer, trocar os nomes de volta.
do $$
declare u uuid := '908b9be0-d2c4-4cb3-af86-93a199bf5a02';
begin
  update workout_plan_exercises set name = 'Tríceps francês na polia' where user_id = u and name = 'Tríceps francês';
  update workout_plan_exercises set name = 'Tríceps testa na polia'   where user_id = u and name = 'Tríceps testa';
  update workout_plan_exercises set name = 'Rosca scott na máquina'   where user_id = u and name = 'Rosca scott';
  update workout_plan_exercises set name = 'Remada baixa aberta'      where user_id = u and name = 'Remada aberta';
  update workout_sets set exercise_name = 'Tríceps francês na polia' where user_id = u and exercise_name = 'Tríceps francês';
  update workout_sets set exercise_name = 'Tríceps testa na polia'   where user_id = u and exercise_name = 'Tríceps testa';
end $$;
