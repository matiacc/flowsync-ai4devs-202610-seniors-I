import Task from '#models/task'
import User from '#models/user'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'

/**
 * Borrado de una tarea (`DELETE /api/v1/tasks/:id`). La spec todavía no lo
 * recoge: los casos salen de la historia E2-10 del backlog.
 */
test.group('Tasks | borrado', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function cuenta(email: string) {
    return User.create({ fullName: null, email, password: 'secreto123' })
  }

  async function tareaDe(email: string) {
    const user = await cuenta(email)
    return Task.create({ title: 'Revisar el informe', status: 'pending', assigneeId: user.id })
  }

  test('borra una tarea ajena y responde 204 sin cuerpo', async ({ client, assert }) => {
    const task = await tareaDe('ada@example.com')
    const otra = await cuenta('grace@example.com')

    const response = await client.delete(`/api/v1/tasks/${task.id}`).withGuard('api').loginAs(otra)

    response.assertStatus(204)
    assert.isEmpty(response.text())
    assert.isNull(await Task.find(task.id))
  })

  test('borrar una tarea que ya no existe responde 404', async ({ client }) => {
    const task = await tareaDe('ada@example.com')
    const user = await cuenta('grace@example.com')
    await task.delete()

    const response = await client.delete(`/api/v1/tasks/${task.id}`).withGuard('api').loginAs(user)

    response.assertStatus(404)
  })

  test('sin sesión responde 401 y no borra nada', async ({ client, assert }) => {
    const task = await tareaDe('ada@example.com')

    const response = await client.delete(`/api/v1/tasks/${task.id}`)

    response.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })
})
