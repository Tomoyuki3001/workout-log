# Workout Log

A gym log that replaces a pen and a notebook. It runs in the browser, works without a signal, and keeps everything on your own device. No account, no ads, no preset workouts.

**[Open the app](https://workout-log-2.vercel.app/)** or [try it with sample workouts](https://workout-log-2.vercel.app/?sample).

It is a new take on [my 2024 workout tracker](https://github.com/Tomoyuki3001/workout-record), which I built by hand before coding agents were common. This time I worked with Claude.

- See your last weight and reps while you log a set
- Pick an exercise from a drawing, or name your own
- See your heaviest set and every past workout for each exercise
- Save and restore a backup file

Built with React, TypeScript, Vite, Tailwind CSS and Dexie (IndexedDB).

## Development

```sh
npm install
npm run dev     # start the app
npm test        # run the tests
npm run build   # check the types and build
```

Open `/?sample` to try it with made-up workouts.

## Credits

Exercise drawings by [Everkinetic](https://github.com/everkinetic/data), resized and converted to WebP, under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
