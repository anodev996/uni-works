using UnityEngine;
using UnityEngine.InputSystem;

public class FPSInput : MonoBehaviour
{
    public float speed = 6.0f;
    public float gravity = -9.8f;
    public float jumpHeight = 1.5f;

    private CharacterController _charController;
    private Vector3 _velocity;

    void Start()
    {
        _charController = GetComponent<CharacterController>();
    }

    void Update()
    {
        // Чтение ввода с клавиатуры (WASD и стрелки)
        Vector2 input = Vector2.zero;
        if (Keyboard.current.wKey.isPressed || Keyboard.current.upArrowKey.isPressed)
            input.y += 1;
        if (Keyboard.current.sKey.isPressed || Keyboard.current.downArrowKey.isPressed)
            input.y -= 1;
        if (Keyboard.current.aKey.isPressed || Keyboard.current.leftArrowKey.isPressed)
            input.x -= 1;
        if (Keyboard.current.dKey.isPressed || Keyboard.current.rightArrowKey.isPressed)
            input.x += 1;

        // Нормализация диагонального движения
        input = input.normalized;

        // Движение
        Vector3 move = transform.right * input.x + transform.forward * input.y;
        _charController.Move(move * speed * Time.deltaTime);

        // Гравитация и прыжок
        if (_charController.isGrounded)
        {
            _velocity.y = -0.5f;
            if (Keyboard.current.spaceKey.wasPressedThisFrame)
            {
                _velocity.y = Mathf.Sqrt(jumpHeight * -2f * gravity);
            }
        }
        else
        {
            _velocity.y += gravity * Time.deltaTime;
        }

        _charController.Move(_velocity * Time.deltaTime);
    }
}