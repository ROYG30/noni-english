/* Content of the tests: fixed questions and reading texts. Word, sentence and grammar questions are drawn from the units. */
window.NONI_EXAMS = {
  // groups of words from the list (English, as in content/data.js)
  groups: {
    nums: ['Fifty', 'Fifteen', 'Thirty', 'Three hundred', 'Forty', 'Twenty', 'Ninety', 'Eighteen', 'Three', 'Five', 'Numbers', 'August', 'November', 'May', 'Month', 'Year', 'Date', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Birthday', 'Summer', 'Soon'],
    house: ['Bathroom', 'Building', 'Classroom', 'Dining room', 'Living room', 'Home', 'Village', 'Market', 'Toilet', 'Sofa', 'Table', 'Picture', 'Flowers', 'Student', 'Lesson', 'Subject', 'Bread', 'Soup', 'Food', 'Meal', 'Candy', 'Family', 'Places', 'Outside', 'Card'],
    verbs: ['Study', 'Teach', 'Hear', 'Kick', 'Do', 'Sell', 'Throw', 'Wait', 'Rest', 'Play', 'Swim', 'Dance', 'Watch', 'Tired', 'Angry', 'Funny', 'Pretty', 'Sweet', 'Dirty', 'Tall', 'Short', 'Special', 'Ready', 'Far', 'Same', 'Other'],
  },
  // [question, right answer, wrong answers]
  fixed: {
    nums: [
      ['What day comes after Monday?', 'Tuesday', ['Sunday', 'Thursday']],
      ['What day comes before Friday?', 'Thursday', ['Wednesday', 'Sunday']],
      ['The first day of the week in Israel is ___.', 'Sunday', ['Monday', 'Friday']],
      ['Twenty + thirty = ___', 'fifty', ['forty', 'ninety']],
      ['Fifteen + three = ___', 'eighteen', ['thirty', 'twenty']],
      ['Fifty + forty = ___', 'ninety', ['thirty', 'three hundred']],
      ['Five, ten, fifteen, ___', 'twenty', ['fifty', 'eighteen']],
      ['Which month is in the summer?', 'August', ['November', 'Sunday']],
      ['There are twelve ___ in a year.', 'months', ['days', 'hours']],
    ],
    house: [
      ['We eat in the ___.', 'dining room', ['bathroom', 'toilet']],
      ['I sit on the ___ in the living room.', 'sofa', ['soup', 'village']],
      ['The students study in the ___.', 'classroom', ['market', 'bathroom']],
      ['We buy bread and flowers at the ___.', 'market', ['lesson', 'bathroom']],
      ['I take a bath in the ___.', 'bathroom', ['classroom', 'dining room']],
      ['The soup is on the ___.', 'table', ['date', 'hobby']],
      ['The ___ is ready for the lesson.', 'student', ['sofa', 'soup']],
    ],
    verbs: [
      ['I ___ in the pool.', 'swim', ['sell', 'teach']],
      ['Kick the ball! Now ___ it with your hands.', 'throw', ['study', 'hear']],
      ['Teachers ___ English.', 'teach', ['throw', 'kick']],
      ['It is late and I am very ___.', 'tired', ['sweet', 'far']],
      ['Candy is ___.', 'sweet', ['angry', 'ready']],
      ['He is not tall. He is ___.', 'short', ['far', 'same']],
      ['We laugh because the story is ___.', 'funny', ['dirty', 'tall']],
      ['Your hands are ___. You need water!', 'dirty', ['angry', 'ready']],
      ['I ___ a movie in the living room.', 'watch', ['sell', 'throw']],
    ],
  },
  // q rows: [question, right answer, wrong answers]; a Hebrew question gets Hebrew answers
  texts: [
    {
      title: "Maya's Family", gloss: 'always = תמיד',
      text: 'My name is Maya. I am eleven years old. I live in a small village in Israel. I have a brother and a sister. My brother, Adam, is fifteen. He is tall and funny. My little sister is three. She is sweet, but she is always tired!\nOn Friday we have a big family meal. My grandmother prepares soup and bread. After the meal my father plays the guitar and I dance.',
      q: [
        ['How old is Maya?', 'Eleven', ['Fifteen', 'Three']],
        ['Where does Maya live?', 'In a village', ['In a classroom', 'In a market']],
        ['Who is fifteen?', "Maya's brother", ["Maya's sister", 'Maya']],
        ['Right or wrong? "Adam is short."', 'Wrong', ['Right']],
        ['What does the family eat on Friday?', 'Soup and bread', ['Candy', 'Flowers']],
        ['מה אבא של מאיה עושה אחרי הארוחה?', 'מנגן בגיטרה', ['רוקד', 'מכין מרק']],
      ],
    },
    {
      title: 'The Class Trip', gloss: 'buys = קונה · happy = שמח',
      text: 'It is Sunday morning. Dan and his class are ready for a special trip. The students are waiting outside. They have food and water.\nFirst, they walk in a big market. Dan buys flowers for his mother. Later, they play in a park for two hours. Then they rest and have a meal.\nAt the end of the day Dan is dirty and tired, but he is happy. "I need a bath!" he says.',
      q: [
        ['What day is the trip?', 'Sunday', ['Friday', 'Tuesday']],
        ['Where are the students waiting?', 'Outside', ['In the classroom', 'In the market']],
        ['What does Dan buy?', 'Flowers', ['Candy', 'Water']],
        ['Right or wrong? "The students play in the park."', 'Right', ['Wrong']],
        ['Why does Dan need a bath?', 'He is dirty', ['He is angry', 'He is late']],
        ['למי דן קונה פרחים?', 'לאמא שלו', ['למורה שלו', 'לאחות שלו']],
      ],
    },
    {
      title: 'The Medal', gloss: 'silver = כסף · second = שנייה · race = תחרות',
      text: 'Tamar is a student. Her hobby is swimming. She swims for one hour every day. It is hard, but she is not angry. She has a goal!\nIn August there is a big race. Many students from other places are in the race. The family is watching.\nTamar is not first. She is second, and she has a silver medal. "Are you sad?" asks her father. "No," says Tamar. "I am happy. I need to prepare for the next race!"',
      q: [
        ["What is Tamar's hobby?", 'Swimming', ['Dance', 'Tennis']],
        ['How many hours does she swim every day?', 'One hour', ['Two hours', 'Five hours']],
        ['When is the race?', 'In August', ['In May', 'In November']],
        ['Right or wrong? "Tamar is first in the race."', 'Wrong', ['Right']],
        ['What does Tamar have at the end?', 'A silver medal', ['A gold medal', 'A picture']],
        ['איך תמר מרגישה בסוף הסיפור?', 'שמחה', ['עצובה', 'כועסת']],
      ],
    },
    {
      title: "Ben's Birthday", gloss: 'sick = חולה · party = מסיבה · calls = מתקשר',
      text: "Today is Ben's birthday. The party is at home, in the living room. There is a big table with food and a lot of candy. Ben has many presents. He has a new guitar from his parents!\nThe music is good and his friends dance. But Tom is not at the party. Tom is Ben's good friend. He is at home because he is sick. Ben is sad.\nLater, Tom calls. \"Happy birthday, Ben! I'm sorry I am not there.\" Now Ben is happy.",
      q: [
        ['Where is the party?', 'In the living room', ['In the classroom', 'In the market']],
        ['What present is from his parents?', 'A guitar', ['A piano', 'A picture']],
        ['Right or wrong? "There is candy on the table."', 'Right', ['Wrong']],
        ['Why is Tom not at the party?', 'He is sick', ['He is angry', 'He is at school']],
        ['Who is Tom?', "Ben's friend", ["Ben's brother", "Ben's father"]],
        ['למה בן שמח בסוף?', 'כי טום התקשר אליו', ['כי הוא קיבל פסנתר', 'כי המסיבה נגמרה']],
      ],
    },
  ],
};
