import Task from '#models/task'
import User from '#models/user'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'

/**
 * `DELETE /api/v1/tasks/:id`. Todavía no hay requisito de borrado en
 * `openspec/specs/tasks/spec.md`.
 */
test.group('Tasks | borrado', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function tarea() {
    const user = await User.create({ email: 'ada@example.com', password: 'secreto123' })
    const task = await Task.create({ title: 'Revisar', status: 'pending', assigneeId: user.id })

    return { user, task }
  }

  test('borra la tarea y responde 204 sin cuerpo', async ({ client, assert }) => {
    const { user, task } = await tarea()

    const response = await client.delete(`/api/v1/tasks/${task.id}`).loginAs(user)

    response.assertStatus(204)
    assert.isEmpty(response.text())
    assert.isNull(await Task.find(task.id))
  })

  test('responde 404 si la tarea no existe', async ({ client }) => {
    const { user, task } = await tarea()
    await task.delete()

    const response = await client.delete(`/api/v1/tasks/${task.id}`).loginAs(user)

    response.assertStatus(404)
  })

  test('sin sesión responde 401 y no borra nada', async ({ client, assert }) => {
    const { task } = await tarea()

    const response = await client.delete(`/api/v1/tasks/${task.id}`)

    response.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })
})
