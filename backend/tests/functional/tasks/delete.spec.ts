import Task from '#models/task'
import User from '#models/user'
import { test } from '@japa/runner'
import testUtils from '@adonisjs/core/services/test_utils'

/**
 * Borrado de una tarea. No hay requisito en `openspec/specs/tasks/spec.md`:
 * sale de la historia E2-10 del backlog (CA-3, CA-10 y CA-11).
 */
test.group('Tasks | borrado', (group) => {
  group.each.setup(() => testUtils.db().withGlobalTransaction())

  async function tareaAjena() {
    const user = await User.create({ email: 'ada@example.com', password: 'secreto123' })

    return Task.create({ title: 'Revisar el informe', status: 'pending', assigneeId: user.id })
  }

  async function tokenDeOtraCuenta(client: any) {
    const credenciales = { email: 'grace@example.com', password: 'secreto123' }
    await User.create(credenciales)
    const login = await client.post('/api/v1/auth/login').json(credenciales)

    return login.body().data.token as string
  }

  test('borra una tarea ajena y responde 204 sin cuerpo', async ({ client, assert }) => {
    const task = await tareaAjena()
    const otra = await Task.create({
      title: 'Esta se queda',
      status: 'pending',
      assigneeId: task.assigneeId,
    })
    const token = await tokenDeOtraCuenta(client)

    const response = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .header('Authorization', `Bearer ${token}`)

    response.assertStatus(204)
    assert.isEmpty(response.text())
    assert.isNull(await Task.find(task.id))
    assert.isNotNull(await Task.find(otra.id))
  })

  test('borrar una tarea que ya no existe responde 404', async ({ client }) => {
    const task = await tareaAjena()
    const token = await tokenDeOtraCuenta(client)
    await task.delete()

    const response = await client
      .delete(`/api/v1/tasks/${task.id}`)
      .header('Authorization', `Bearer ${token}`)

    response.assertStatus(404)
  })

  test('sin sesión no se borra nada', async ({ client, assert }) => {
    const task = await tareaAjena()

    const response = await client.delete(`/api/v1/tasks/${task.id}`)

    response.assertStatus(401)
    assert.isNotNull(await Task.find(task.id))
  })
})
