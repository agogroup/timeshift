import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // 管理者を作成
  const admin = await prisma.admin.upsert({
    where: { token: 'admin123' },
    update: {},
    create: {
      name: '管理者',
      token: 'admin123'
    }
  })
  console.log('Created admin:', admin)

  // 従業員を作成
  const user1 = await prisma.user.upsert({
    where: { token: 'employee001' },
    update: {},
    create: {
      name: '山田太郎',
      token: 'employee001',
      role: 'EMPLOYEE'
    }
  })

  const user2 = await prisma.user.upsert({
    where: { token: 'employee002' },
    update: {},
    create: {
      name: '佐藤花子',
      token: 'employee002',
      role: 'EMPLOYEE'
    }
  })

  const user3 = await prisma.user.upsert({
    where: { token: 'employee003' },
    update: {},
    create: {
      name: '田中一郎',
      token: 'employee003',
      role: 'EMPLOYEE'
    }
  })

  console.log('Created users:', { user1, user2, user3 })

  // 固定シフトを作成
  // 山田太郎: 月・水・金 9:00-17:00
  await prisma.recurringShift.createMany({
    data: [
      { userId: user1.id, dayOfWeek: 1, startTime: '09:00', endTime: '17:00', isActive: true },
      { userId: user1.id, dayOfWeek: 3, startTime: '09:00', endTime: '17:00', isActive: true },
      { userId: user1.id, dayOfWeek: 5, startTime: '09:00', endTime: '17:00', isActive: true }
    ],
    skipDuplicates: true
  })

  // 佐藤花子: 火・木・土 10:00-18:00
  await prisma.recurringShift.createMany({
    data: [
      { userId: user2.id, dayOfWeek: 2, startTime: '10:00', endTime: '18:00', isActive: true },
      { userId: user2.id, dayOfWeek: 4, startTime: '10:00', endTime: '18:00', isActive: true },
      { userId: user2.id, dayOfWeek: 6, startTime: '10:00', endTime: '18:00', isActive: true }
    ],
    skipDuplicates: true
  })

  // 田中一郎: 月〜金 13:00-22:00
  await prisma.recurringShift.createMany({
    data: [
      { userId: user3.id, dayOfWeek: 1, startTime: '13:00', endTime: '22:00', isActive: true },
      { userId: user3.id, dayOfWeek: 2, startTime: '13:00', endTime: '22:00', isActive: true },
      { userId: user3.id, dayOfWeek: 3, startTime: '13:00', endTime: '22:00', isActive: true },
      { userId: user3.id, dayOfWeek: 4, startTime: '13:00', endTime: '22:00', isActive: true },
      { userId: user3.id, dayOfWeek: 5, startTime: '13:00', endTime: '22:00', isActive: true }
    ],
    skipDuplicates: true
  })

  console.log('Created recurring shifts')

  console.log('Seed completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
