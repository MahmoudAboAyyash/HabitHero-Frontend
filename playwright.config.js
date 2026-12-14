import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:4173'
const api = 'http://127.0.0.1:18080'

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL,
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
  webServer: [
    {
      cwd: process.env.HABIT_BACKEND || '../HabitHero-Backend',
      command: 'sh mvnw -B -ntp spring-boot:run -Dspring-boot.run.useTestClasspath=true',
      env: {
        SERVER_ADDRESS: '127.0.0.1',
        PORT: '18080',
        DATABASE_JDBC_URL: 'jdbc:h2:mem:e2e',
        DATABASE_USERNAME: 'sa',
        DATABASE_PASSWORD: '',
        SPRING_JPA_HIBERNATE_DDL_AUTO: 'create-drop',
        APP_FRONTEND_ORIGIN: baseURL,
      },
      url: api + '/api/habits',
      timeout: 240000,
    },
    {
      command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
      env: { VITE_API_BASE_URL: api },
      url: baseURL,
    },
  ],
})
