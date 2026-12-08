import Task from '#models/task'
import User from '#models/user'
import testUtils from '@adonisjs/core/services/test_utils'
import { test } from '@japa/runner'

/**
 * `DELETE /api/v1/tasks/:id`. La spec viva todavía no recoge el borrado, así
 * que estos tests no citan ningún requisito.
 */
async function createUserWithTask() {
  const user = await User.create({
    fullName: 'Ada Lovelace',
    email: 'ada.delete@example.com',
    password: 'secreto123',
  })
  const task = await Task.create({ title: 'Revisar', status: 'pending', assigneeId: user.id })
  const token = await User.accessTokens.create(user)

  return { task, token: token.value!.release() }
}

test.group('Tasks / borrado', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  test('borrar una tarea responde 204 sin cuerpo y la tarea deja de existir', async ({
    client,
    assert,
  }) => {
    const { task, token } = await createUserWithTask()

    const response = await client.delete(`/api/v1/tasks/${task.id}`).bearerToken(token)

    response.assertStatus(204)
    assert.isEmpty(response.text())
    assert.isNull(await Task.find(task.id))
  })

  test('se puede borrar una tarea ajena y hecha, y las demás siguen ahí', async ({
    client,
    assert,
  }) => {
    const { task, token } = await createUserWithTask()
    const other = await User.create({
      fullName: 'Grace Hopper',
      email: 'grace.delete@example.com',
      password: 'secreto123',
    })
    const foreign = await Task.create({ title: 'Ajena', status: 'done', assigneeId: other.id })

    const response = await client.delete(`/api/v1/tasks/${foreign.id}`).bearerToken(token)

    response.assertStatus(204)
    assert.isNull(await Task.find(foreign.id))
    assert.isNotNull(await Task.find(task.id))
  })

  test('borrar una tarea que no existe responde 404', async ({ client }) => {
    const { task, token } = await createUserWithTask()
    await task.delete()

    const response = await client.delete(`/api/v1/tasks/${task.id}`).bearerToken(token)

    response.assertStatus(404)
  })

  test('sin sesión responde 401 y la tarea sigue ahí', async ({ client, assert }) => {
    const { task } = await createUserWithTask()

    const response = await client.delete(`/api/v1/tasks/${task.id}`)

    response.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })
})
