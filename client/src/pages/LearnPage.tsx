
import React, { useEffect, useState } from 'react';
import { api } from '../services/api';

type Question = {
  q: string;
  options: string[];
  answer: number;
  explanation: string;
};

const ARTICLES = [
  {
    id: 'budgeting-basics',
    title: 'A Simple Guide to Monthly Budgeting',
    readTime: '5 min read',
    summary: 'Learn how to plan your income and expenses.',
    content: `A budget is a plan for how you will use your money during a particular period, usually one month. First, write down all the money you receive, such as salary, allowance or part-time income. Next, list your expenses, including food, travel, rent, bills and entertainment.

Separate needs from wants. Needs are essential expenses, while wants are things you would like to buy but can live without. Set aside an amount for savings before spending the rest. For example, if you receive ₹8,000 in a month, you could plan ₹4,000 for needs, ₹2,400 for wants and ₹1,600 for savings. These amounts are only an example. Adjust your budget to your real situation.

Track your spending during the month and compare it with your plan. If you spend more in one category, make a small adjustment in another category. A budget is not meant to stop you from enjoying life. It helps you make informed choices and avoid running out of money.`,
  },
  {
    id: 'saving-money',
    title: 'How to Build a Regular Saving Habit',
    readTime: '4 min read',
    summary: 'Small and regular savings can help you reach your goals.',
    content: `Saving means keeping a part of your income for future use instead of spending all of it now. Begin with a realistic amount, even if it is small. Save regularly, such as every week or whenever you receive your allowance or income.

Give your savings a purpose. You may be saving for books, a laptop, education, travel or an emergency. Keeping a separate record of each goal can help you see your progress. Try to save before making optional purchases rather than waiting to see what money is left at the end of the month.

Avoid comparing your savings with other people. Your income, responsibilities and goals may be different. The important habit is to save consistently and review your progress.`,
  },
  {
    id: 'emergency-fund',
    title: 'Understanding an Emergency Fund',
    readTime: '4 min read',
    summary: 'Prepare for unexpected expenses without disturbing your regular budget.',
    content: `An emergency fund is money kept aside for unexpected and necessary expenses. Examples include an urgent medical bill, an essential repair or an unexpected travel requirement. It is different from money saved for shopping, entertainment or planned purchases.

Start with a small target that is possible for you. Add to it regularly and keep it somewhere safe and accessible. Use it only for genuine emergencies. If you use some of the money, try to rebuild the fund gradually.

An emergency fund can reduce the need to borrow money when an unexpected expense occurs. The right target depends on your income, expenses and responsibilities. Build it step by step rather than feeling that you must save a large amount immediately.`,
  },
  {
    id: 'responsible-credit',
    title: 'Using Credit Responsibly',
    readTime: '5 min read',
    summary: 'Understand borrowing, interest and payment due dates.',
    content: `Credit allows you to use borrowed money and repay it later. Credit cards and buy-now-pay-later services may be convenient, but they are not extra income. Any amount borrowed must be repaid according to the terms.

Before using credit, understand the interest rate, fees, due date and penalties for late payment. Paying only the minimum amount on a credit card can leave a balance that continues to attract interest. Missing payments may also affect your credit history.

Borrow only when you understand how you will repay the amount. Avoid borrowing for unnecessary purchases and never share your PIN, password or one-time password with anyone.`,
  },
];



const AWARENESS = [
  {
    id: 'debt-trap',
    title: 'Avoiding BNPL and Credit Card Debt Traps',
    summary: 'Understand interest, late fees and repayment.',
    detail: 'Read all charges and payment dates before using credit. Borrow only when you have a clear repayment plan.',
  },
  {
    id: 'smart-shopping',
    title: 'Smart Shopping',
    summary: 'Compare prices and avoid unnecessary spending.',
    detail: 'Make a shopping list, compare prices, check product details and avoid impulse purchases.',
  },
  {
    id: 'digital-safety',
    title: 'Digital Payment Safety',
    summary: 'Protect yourself while using UPI and other digital payments.',
    detail: 'Never share your UPI PIN or OTP. Verify the recipient before approving a payment. You do not need to enter your UPI PIN to receive money.',
  },
];

const QUESTION_BANK: Question[] = [
  {
    q: 'What is a budget?',
    options: ['A plan for income and expenses', 'A type of bank card', 'A loan from a bank', 'A shopping bill'],
    answer: 0,
    explanation: 'A budget is a plan that helps you manage the money you receive and spend.',
  },
  {
    q: 'You receive ₹1,000 and save 10%. How much do you save?',
    options: ['₹10', '₹50', '₹100', '₹200'],
    answer: 2,
    explanation: '10% of ₹1,000 is ₹100.',
  },
  {
    q: 'Which is an example of a need?',
    options: ['A new video game', 'Basic food', 'A luxury watch', 'A concert ticket'],
    answer: 1,
    explanation: 'Food is a basic need. The other options are generally wants.',
  },
  {
    q: 'What is an emergency fund used for?',
    options: ['Daily entertainment', 'Unplanned necessary expenses', 'Luxury shopping', 'Online games'],
    answer: 1,
    explanation: 'An emergency fund is kept for unexpected and necessary expenses.',
  },
  {
    q: 'What does ATM stand for?',
    options: ['Any Time Money', 'Automated Teller Machine', 'Automatic Transfer Mode', 'Account Tracking Method'],
    answer: 1,
    explanation: 'ATM stands for Automated Teller Machine.',
  },
  {
    q: 'What should you do before taking a loan?',
    options: ['Ignore the interest rate', 'Check repayment terms and charges', 'Borrow the maximum amount', 'Share your PIN'],
    answer: 1,
    explanation: 'Always understand the interest, fees, due dates and repayment conditions before borrowing.',
  },
  {
    q: 'What is the safest action if someone asks for your UPI PIN to send you money?',
    options: ['Share it', 'Send your OTP too', 'Do not share it', 'Post it online'],
    answer: 2,
    explanation: 'Never share your UPI PIN. You do not need it to receive money.',
  },
  {
    q: 'What is saving?',
    options: ['Spending all your income', 'Keeping money for future use', 'Borrowing money', 'Paying a late fee'],
    answer: 1,
    explanation: 'Saving means keeping some money for future needs or goals.',
  },
  {
    q: 'Which habit can help reduce unnecessary spending?',
    options: ['Shopping without a plan', 'Ignoring prices', 'Making a shopping list', 'Buying because of advertisements'],
    answer: 2,
    explanation: 'A shopping list helps you focus on what you need and avoid impulse purchases.',
  },
  {
    q: 'What does interest on a loan generally mean?',
    options: ['The cost of borrowing money', 'A shopping discount', 'A bank holiday', 'A free gift'],
    answer: 0,
    explanation: 'Interest is generally the cost paid for borrowing money.',
  },
  {
    q: 'What is diversification in investing?',
    options: ['Putting all money in one investment', 'Spreading money across different investments', 'Spending all savings', 'Avoiding a budget'],
    answer: 1,
    explanation: 'Diversification spreads investments to avoid depending on only one investment.',
  },
  {
    q: 'Which detail should you check before making a digital payment?',
    options: ['The recipient details and amount', 'The phone wallpaper', 'The number of apps installed', 'The screen brightness'],
    answer: 0,
    explanation: 'Check the recipient and amount carefully before confirming a payment.',
  },
  {
    q: 'If your income is ₹5,000 and your expenses are ₹4,200, how much remains?',
    options: ['₹200', '₹500', '₹800', '₹1,200'],
    answer: 2,
    explanation: '₹5,000 minus ₹4,200 leaves ₹800.',
  },
  {
    q: 'What is a fixed expense?',
    options: ['An expense that is usually regular and predictable', 'An unexpected gift', 'A one-time lottery win', 'A random sale'],
    answer: 0,
    explanation: 'A fixed expense is generally regular and predictable, such as monthly rent.',
  },
  {
    q: 'Why should you check your bank statements?',
    options: ['To find errors or unfamiliar transactions', 'To increase shopping', 'To share your password', 'To avoid saving'],
    answer: 0,
    explanation: 'Checking statements helps you track spending and notice unfamiliar transactions.',
  },
];

const shuffle = <T,>(items: T[]): T[] => {
  const shuffled = [...items];

  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  return shuffled;
};

const getRandomQuestions = () => shuffle(QUESTION_BANK).slice(0, 5);

export function LearnPage() {
  const [tab, setTab] = useState('articles');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quizQuestions, setQuizQuestions] = useState<Question[]>(getRandomQuestions);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answerChecked, setAnswerChecked] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizScore, setQuizScore] = useState(0);
  const [savingScore, setSavingScore] = useState(false);
  const [answerHistory, setAnswerHistory] = useState<boolean[]>([]);

  const question = quizQuestions[currentQuestion];

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      await api.get('/literacy');
    } catch {
      setError('Unable to load learning progress. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const checkAnswer = () => {
    if (selectedAnswer === null || answerChecked) return;

    setAnswerHistory((previous) => [
      ...previous,
      selectedAnswer === question.answer,
    ]);

    setAnswerChecked(true);
  };

  const finishQuiz = async () => {
    const correctAnswers = answerHistory.filter(Boolean).length;
    const score = Math.round((correctAnswers / quizQuestions.length) * 100);

    setQuizScore(score);
    setQuizFinished(true);
    setSavingScore(true);

    try {
      await api.post('/literacy/quiz-score', {
        quizId: 'random-finance-quiz',
        score,
      });
      await load();
    } catch {
      setError('Quiz completed, but the score could not be saved.');
    } finally {
      setSavingScore(false);
    }
  };

  const nextQuestion = () => {
    if (currentQuestion < quizQuestions.length - 1) {
      setCurrentQuestion((previous) => previous + 1);
      setSelectedAnswer(null);
      setAnswerChecked(false);
    } else {
      finishQuiz();
    }
  };

  const restartQuiz = () => {
    setQuizQuestions(getRandomQuestions());
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setAnswerChecked(false);
    setQuizFinished(false);
    setQuizScore(0);
    setAnswerHistory([]);
  };

  const isCorrect = selectedAnswer === question.answer;
  const correctCount = answerHistory.filter(Boolean).length;
  const incorrectCount = answerHistory.length - correctCount;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Learning Center</h1>
        <p className="text-gray-500">
          Learn about money, build good financial habits and test your knowledge.
        </p>
      </div>

      {error && (
        <div className="bg-red-100 text-red-700 p-3 rounded-lg">
          {error}
        </div>
      )}

      {loading && (
        <p className="text-center py-4">Loading learning materials...</p>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          ['articles', 'Articles'],
          ['videos', 'Videos'],
          ['awareness', 'Awareness'],
          ['quiz', 'Quiz'],
        ].map(([value, label]) => (
          <button
            key={value}
            onClick={() => setTab(value)}
            className={`px-4 py-2 rounded-lg ${
              tab === value
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Articles */}
      {tab === 'articles' && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">
            Financial Literacy Articles
          </h2>

          {ARTICLES.map((article) => (
            <article
              key={article.id}
              className="border rounded-xl p-4 space-y-3"
            >
              <div>
                <h3 className="font-semibold text-lg">
                  {article.title}
                </h3>
                <p className="text-sm text-gray-500">
                  {article.readTime}
                </p>
                <p className="text-gray-600">{article.summary}</p>
              </div>

              <p className="whitespace-pre-line leading-7">
                {article.content}
              </p>
            </article>
          ))}
        </section>
      )}

            {/* Videos */}
      {tab === 'videos' && (
        <section className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold">
              Financial Learning Video
            </h2>
            <p className="text-sm text-gray-500 mt-1">
              Learn the basics of budgeting and saving money.
            </p>
          </div>

          <div className="border rounded-xl p-4 space-y-4 bg-white dark:bg-slate-900">
            <video
  src="/videos/budgeting-and-saving.MP4"
  controls
  playsInline
  preload="metadata"
  muted={false}
  autoPlay={false}
  className="w-full rounded-xl bg-black"
  style={{ display: 'block' }}
>
  Your browser does not support video playback.
</video>
            <div>
              <h3 className="font-semibold text-lg">
                Budgeting and Saving
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                Learn how to plan your income, manage expenses and develop a regular saving habit.
              </p>
            </div>

            <div className="pt-2">
              <h4 className="font-semibold text-sm mb-2">
                Key Takeaways
              </h4>
              <ul className="list-disc pl-5 space-y-1 text-sm text-gray-600 dark:text-gray-400">
                <li>Understand the importance of budgeting.</li>
                <li>Plan your income and expenses.</li>
                <li>Develop a regular saving habit.</li>
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Awareness */}
      {tab === 'awareness' && (
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">
            Financial Awareness
          </h2>

          {AWARENESS.map((item) => (
            <div
              key={item.id}
              className="border rounded-xl p-4 space-y-2"
            >
              <h3 className="font-semibold">{item.title}</h3>
              <p className="text-gray-600">{item.summary}</p>
              <p>{item.detail}</p>
            </div>
          ))}
        </section>
      )}

      {/* Quiz */}
      {tab === 'quiz' && (
        <section className="border rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-xl font-semibold">
              Random Finance Quiz
            </h2>
            <p className="text-gray-500">
              Five simple questions are randomly selected each time you start a quiz.
            </p>
          </div>

          {!quizFinished ? (
            <>
              <p className="text-gray-500">
                Question {currentQuestion + 1} of {quizQuestions.length}
              </p>

              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 h-2 rounded-full"
                  style={{
                    width: `${((currentQuestion + 1) / quizQuestions.length) * 100}%`,
                  }}
                />
              </div>

              <h3 className="font-semibold text-lg">
                {question.q}
              </h3>

              <div className="space-y-2">
                {question.options.map((option, index) => (
                  <button
                    key={option}
                    disabled={answerChecked}
                    onClick={() => setSelectedAnswer(index)}
                    className={`block w-full text-left border rounded-lg p-3 ${
                      answerChecked && index === question.answer
                        ? 'bg-green-100 border-green-500'
                        : answerChecked && index === selectedAnswer
                        ? 'bg-red-100 border-red-500'
                        : selectedAnswer === index
                        ? 'bg-blue-100 border-blue-500'
                        : 'bg-white'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>

              {answerChecked && (
                <div
                  className={`p-3 rounded-lg ${
                    isCorrect
                      ? 'bg-green-100 text-green-800'
                      : 'bg-red-100 text-red-800'
                  }`}
                >
                  <p className="font-semibold">
                    {isCorrect ? 'Correct answer!' : 'Incorrect answer!'}
                  </p>

                  {!isCorrect && (
                    <p>
                      Correct answer: {question.options[question.answer]}
                    </p>
                  )}

                  <p>{question.explanation}</p>
                </div>
              )}

              {!answerChecked ? (
                <button
                  onClick={checkAnswer}
                  disabled={selectedAnswer === null}
                  className="bg-blue-600 text-white px-5 py-2 rounded-lg disabled:opacity-50"
                >
                  Check Answer
                </button>
              ) : (
                <button
                  onClick={nextQuestion}
                  className="bg-blue-600 text-white px-5 py-2 rounded-lg"
                >
                  {currentQuestion === quizQuestions.length - 1
                    ? 'Finish Quiz'
                    : 'Next Question'}
                </button>
              )}
            </>
          ) : (
            <div className="text-center space-y-4">
              <h3 className="text-2xl font-bold">
                Quiz Completed!
              </h3>

              <p className="text-lg">
                Your score: {quizScore}%
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                <div className="rounded-lg bg-green-50 p-3">
                  <p className="text-2xl font-bold text-green-700">
                    {correctCount}
                  </p>
                  <p className="text-sm text-gray-600">
                    Correct answers
                  </p>
                </div>

                <div className="rounded-lg bg-red-50 p-3">
                  <p className="text-2xl font-bold text-red-700">
                    {incorrectCount}
                  </p>
                  <p className="text-sm text-gray-600">
                    Incorrect answers
                  </p>
                </div>

                <div className="rounded-lg bg-blue-50 p-3">
                  <p className="text-2xl font-bold text-blue-700">
                    {quizQuestions.length}
                  </p>
                  <p className="text-sm text-gray-600">
                    Total questions
                  </p>
                </div>
              </div>

              {savingScore && <p>Saving your score...</p>}

              <button
                onClick={restartQuiz}
                className="bg-blue-600 text-white px-5 py-2 rounded-lg"
              >
                Try a Quiz
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
