import Task from '#models/task'
import User from '#models/user'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'

/** `DELETE /api/v1/tasks/:id`. */
test.group('Tasks | borrado', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function cuenta(email: string) {
    return User.create({ fullName: 'Ada Lovelace', email, password: 'secreto123' })
  }

  async function tokenDe(user: User) {
    const token = await User.accessTokens.create(user)
    return token.value!.release()
  }

  async function tareaDe(user: User) {
    return Task.create({ title: 'Revisar el informe', status: 'pending', assigneeId: user.id })
  }

  test('borra una tarea ajena y responde 204 sin cuerpo', async ({ client, assert }) => {
    const task = await tareaDe(await cuenta('ada@example.com'))
    const token = await tokenDe(await cuenta('grace@example.com'))

    const response = await client.delete(`/api/v1/tasks/${task.id}`).bearerToken(token)

    response.assertStatus(204)
    assert.isEmpty(response.text())
    assert.isNull(await Task.find(task.id))
  })

  test('responde 404 si la tarea no existe', async ({ client }) => {
    const token = await tokenDe(await cuenta('ada@example.com'))

    const response = await client.delete('/api/v1/tasks/999999').bearerToken(token)

    response.assertStatus(404)
  })

  test('sin token responde 401 y no borra nada', async ({ client, assert }) => {
    const task = await tareaDe(await cuenta('ada@example.com'))

    const response = await client.delete(`/api/v1/tasks/${task.id}`)

    response.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })
})
