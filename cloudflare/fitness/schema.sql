-- Fitness is never part of the permanent coding archive. No IDs, times or counts.
CREATE TABLE IF NOT EXISTS fitness_daily (
  day TEXT NOT NULL CHECK(length(day)=10 AND date(day,'+0 days') IS day),
  sport TEXT NOT NULL CHECK(sport IN (
    'American Football', 'Archery', 'Australian Football', 'Badminton', 'Barre', 'Baseball',
    'Basketball', 'Bowling', 'Boxing', 'Cardio Dance', 'Climbing', 'Cooldown', 'Core Training',
    'Cricket', 'Cross Country Skiing', 'Cross Training', 'CrossFit', 'Curling', 'Cycling',
    'Dance', 'Dance Inspired Training', 'Disc Sports', 'Downhill Skiing', 'Elliptical',
    'Equestrian Sports', 'Fencing', 'Fishing', 'Fitness Gaming', 'Flexibility',
    'Functional Strength Training', 'Golf', 'Gymnastics', 'Hand Cycling', 'Handball',
    'High Intensity Interval Training', 'Hiking', 'Hockey', 'Hunting', 'Jump Rope', 'Kickboxing',
    'Lacrosse', 'Martial Arts', 'Mind And Body', 'Mixed Cardio',
    'Mixed Metabolic Cardio Training', 'Paddle Sports', 'Pickleball', 'Pilates', 'Play',
    'Preparation And Recovery', 'Racquetball', 'RowErg', 'Rowing', 'Rugby', 'Running', 'Sailing',
    'Skating Sports', 'SkiErg', 'Snow Sports', 'Snowboarding', 'Soccer', 'Social Dance',
    'Softball', 'Squash', 'Stair Climbing', 'Stairs', 'Step Training', 'Surfing Sports',
    'Swim Bike Run', 'Swimming', 'Table Tennis', 'Tai Chi', 'Tennis', 'Track And Field',
    'Traditional Strength Training', 'Transition', 'Underwater Diving', 'Volleyball', 'Walking',
    'Water Fitness', 'Water Polo', 'Water Sports', 'Wheelchair Run Pace', 'Wheelchair Walk Pace',
    'Wrestling', 'Yoga'
  )),
  PRIMARY KEY(day,sport)
) STRICT, WITHOUT ROWID;
